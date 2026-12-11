import { NextResponse } from "next/server";
import { z } from "zod";

import { runBrainTurn } from "@/lib/ai/brain";
import { getChannelGreeting } from "@/lib/ai/channel-greetings";
import {
  findConversation,
  getOrCreateConversation,
  resetConversationContext,
  setConversationLocale,
  upsertUnifiedUser,
} from "@/lib/ai/memory";
import { BrainNotConfiguredError, RateLimitError, type Locale } from "@/lib/ai/types";
import { site } from "@/lib/site";
import {
  answerTelegramCallbackQuery,
  isTelegramConfigured,
  isValidTelegramSecret,
  sendTelegramChatAction,
  sendTelegramMessage,
  type InlineButton,
  type LinkButton,
} from "@/lib/telegram";

// Not edge — same reasoning as app/api/chat/route.ts: the tool-calling loop
// makes multiple sequential upstream round-trips.
export const runtime = "nodejs";

const TelegramUpdateSchema = z.object({
  message: z
    .object({
      chat: z.object({ id: z.number() }),
      text: z.string().optional(),
      from: z.object({ language_code: z.string().optional() }).optional(),
    })
    .optional(),
  callback_query: z
    .object({
      id: z.string(),
      data: z.string().optional(),
      message: z.object({ chat: z.object({ id: z.number() }) }).optional(),
      from: z.object({ language_code: z.string().optional() }).optional(),
    })
    .optional(),
});

function detectLocale(languageCode: string | undefined): Locale {
  const code = languageCode?.toLowerCase() ?? "";
  if (code.startsWith("fa")) return "fa";
  if (code.startsWith("it")) return "it";
  return "en";
}

/** The language picked on /start (stored on the conversation) wins; language_code is only a first guess for a chat we haven't seen yet. */
async function resolveLocale(chatId: number, languageCode: string | undefined): Promise<Locale> {
  const conversation = await findConversation("telegram", String(chatId)).catch(() => null);
  return conversation?.locale ?? detectLocale(languageCode);
}

// Shown before we know the visitor's language, so it's bilingual.
const CHOOSE_LANGUAGE = "Please choose your language:\nScelga la lingua:\nلطفا زبان خود را انتخاب کنید:";

const LANGUAGE_BUTTONS: InlineButton[] = [
  { text: "English", callbackData: "lang:en" },
  { text: "Italiano", callbackData: "lang:it" },
  { text: "فارسی", callbackData: "lang:fa" },
];

const FALLBACK: Record<Locale, string> = {
  en: "Sorry, something went wrong on my end. Please try again in a moment.",
  it: "Mi dispiace, qualcosa è andato storto da parte mia. Riprovi tra un attimo.",
  fa: "متاسفم، یک مشکلی پیش آمد. لطفا کمی بعد دوباره امتحان کنید.",
};

const RATE_LIMITED: Record<Locale, string> = {
  en: "You've sent a lot of messages in a short time — please wait a few minutes and try again.",
  it: "Ha inviato molti messaggi in poco tempo: attenda qualche minuto e riprovi.",
  fa: "در مدت کوتاهی پیام‌های زیادی فرستادید — لطفا چند دقیقه صبر کنید و دوباره امتحان کنید.",
};

const WELCOME: Record<Locale, string> = {
  en: "Hi! I'm Nura, Roya's AI assistant — ask me anything about her work, services, or how to get in touch.",
  it: "Buongiorno! Sono Nura, l'assistente IA di Roya: mi chieda pure del suo lavoro, dei suoi servizi o di come contattarla.",
  fa: "سلام! من نورا هستم، دستیار هوشمند رویا — هر سوالی درباره کار، خدمات یا راه ارتباط با او دارید بپرسید.",
};

const HELP: Record<Locale, string> = {
  en: "Just type your question and I'll answer using what I know about Roya's work. Commands: /start to begin again, /language to switch between English, Italian and Persian, /reset to clear our conversation history and start fresh, /website to open Roya's website.",
  it: "Scriva semplicemente la sua domanda e risponderò in base a ciò che so del lavoro di Roya. Comandi: /start per ricominciare, /language per cambiare lingua tra italiano, inglese e persiano, /reset per cancellare la cronologia della conversazione e ripartire da zero, /website per aprire il sito di Roya.",
  fa: "کافیست سوالتان را تایپ کنید تا با اطلاعاتی که از کار رویا دارم پاسخ دهم. دستورها: /start برای شروع دوباره، /language برای تغییر زبان بین فارسی، انگلیسی و ایتالیایی، /reset برای پاک‌کردن تاریخچه گفتگو و شروع تازه، /website برای رفتن به وب‌سایت رویا.",
};

const RESET_DONE: Record<Locale, string> = {
  en: "Done — I've cleared our conversation history. What would you like to know?",
  it: "Fatto: ho cancellato la cronologia della nostra conversazione. Cosa le piacerebbe sapere?",
  fa: "انجام شد — تاریخچه گفتگویمان پاک شد. چه چیزی می‌خواهید بدانید؟",
};

const DEFAULT_QUICK_REPLIES: Record<Locale, string[]> = {
  en: ["Services", "Book a call", "Talk to a human"],
  it: ["Servizi", "Prenotare una consulenza", "Parlare con una persona"],
  fa: ["خدمات", "رزرو مشاوره", "صحبت با انسان"],
};

/** DB-editable (see /admin/settings) with a hardcoded fallback — resolved fresh per message since getChannelGreeting is cached, not to avoid a DB round trip on every reply. */
async function getQuickReplies(locale: Locale): Promise<string[]> {
  const greeting = await getChannelGreeting("telegram", locale);
  return greeting.quickReplies.length ? greeting.quickReplies : DEFAULT_QUICK_REPLIES[locale];
}

const WEBSITE: Record<Locale, string> = {
  en: "Here's Roya's website: her services, projects and how to get in touch.",
  it: "Ecco il sito di Roya: i suoi servizi, i suoi progetti e come contattarla.",
  fa: "این وب‌سایت رویاست: خدمات، پروژه‌ها و راه‌های ارتباط با او.",
};

const WEBSITE_LABEL: Record<Locale, string> = {
  en: "Visit website",
  it: "Visiti il sito",
  fa: "مشاهده‌ی وب‌سایت",
};

/** The /website reply's button — opens the site in the visitor's language. */
function websiteButton(locale: Locale): LinkButton {
  return { text: WEBSITE_LABEL[locale], url: `${site.url}/${locale}` };
}

function toInlineButtons(replies: string[]): InlineButton[] {
  return replies.map((text, i) => ({ text, callbackData: `qr:${i}` }));
}

/** Shared by both a typed message and a quick-reply button tap — same brain call, same reply shape. */
async function handleUserText(chatId: number, locale: Locale, text: string): Promise<void> {
  await sendTelegramChatAction(chatId);

  try {
    const result = await runBrainTurn({
      channel: "telegram",
      channelSessionId: String(chatId),
      locale,
      userMessage: text,
    });
    if (!result.paused) {
      await sendTelegramMessage(chatId, result.reply, toInlineButtons(await getQuickReplies(locale)));
    }
  } catch (err) {
    const reply =
      err instanceof RateLimitError
        ? RATE_LIMITED[locale]
        : err instanceof BrainNotConfiguredError
          ? FALLBACK[locale]
          : FALLBACK[locale];

    if (!(err instanceof RateLimitError) && !(err instanceof BrainNotConfiguredError)) {
      console.error("[telegram webhook] runBrainTurn failed:", err);
    }

    await sendTelegramMessage(chatId, reply).catch((sendErr) => {
      console.error("[telegram webhook] failed to send error reply:", sendErr);
    });
  }
}

/** Sent once the visitor taps a language button — saves the choice, then greets them in it. */
async function handleLanguageChoice(chatId: number, locale: Locale): Promise<void> {
  const conversation = await getOrCreateConversation("telegram", String(chatId), locale);
  if (conversation.locale !== locale) await setConversationLocale(conversation.id, locale);

  const greeting = await getChannelGreeting("telegram", locale);
  await sendTelegramMessage(chatId, greeting.welcomeMessage || WELCOME[locale], toInlineButtons(await getQuickReplies(locale)));
}

/** /start, /language, /help, /reset, /website never reach the LLM — cheap, and don't need rate limiting. Still register the chat_id in unified_users/conversations so a visitor's very first interaction (a command) is tracked like any other. */
async function handleCommand(command: string, chatId: number, locale: Locale): Promise<boolean> {
  if (!["/start", "/language", "/help", "/reset", "/website"].includes(command)) return false;

  const conversation = await getOrCreateConversation("telegram", String(chatId), locale);
  await upsertUnifiedUser("telegram", String(chatId));

  const buttons = toInlineButtons(await getQuickReplies(locale));

  if (command === "/start" || command === "/language") {
    await sendTelegramMessage(chatId, CHOOSE_LANGUAGE, LANGUAGE_BUTTONS);
  } else if (command === "/help") {
    await sendTelegramMessage(chatId, HELP[locale], buttons);
  } else if (command === "/reset") {
    await resetConversationContext(conversation.id);
    await sendTelegramMessage(chatId, RESET_DONE[locale], buttons);
  } else {
    await sendTelegramMessage(chatId, WEBSITE[locale], undefined, websiteButton(locale));
  }

  return true;
}

export async function POST(request: Request) {
  // Nothing usable without both a token and a webhook secret. Ack with 200
  // so Telegram doesn't treat this as a delivery failure and keep retrying.
  if (!(await isTelegramConfigured())) {
    return NextResponse.json({ ok: true });
  }

  const secretHeader = request.headers.get("x-telegram-bot-api-secret-token");
  if (!(await isValidTelegramSecret(secretHeader))) {
    return NextResponse.json({ error: "invalid_secret" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: true });
  }

  const parsed = TelegramUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: true });
  }

  const { message, callback_query: callbackQuery } = parsed.data;

  if (callbackQuery?.message) {
    const chatId = callbackQuery.message.chat.id;
    const languageMatch = callbackQuery.data?.match(/^lang:(en|fa|it)$/);
    const match = callbackQuery.data?.match(/^qr:(\d+)$/);

    await answerTelegramCallbackQuery(callbackQuery.id);
    if (languageMatch) {
      await handleLanguageChoice(chatId, languageMatch[1] as Locale).catch((err) => {
        console.error("[telegram webhook] language choice failed:", err);
      });
      return NextResponse.json({ ok: true });
    }

    const locale = await resolveLocale(chatId, callbackQuery.from?.language_code);
    if (match) {
      const replies = await getQuickReplies(locale);
      const text = replies[Number(match[1])];
      if (text) await handleUserText(chatId, locale, text);
    }
    return NextResponse.json({ ok: true });
  }

  const text = message?.text?.trim();
  const chatId = message?.chat.id;

  // Ignore anything without plain text (stickers, edits, channel posts, etc.).
  if (!chatId || !text) {
    return NextResponse.json({ ok: true });
  }

  const locale = await resolveLocale(chatId, message?.from?.language_code);
  const command = text.split(/\s/)[0].split("@")[0].toLowerCase();

  const handled = await handleCommand(command, chatId, locale).catch((err) => {
    console.error("[telegram webhook] command handling failed:", err);
    return true; // don't fall through to the brain on a broken command path
  });
  if (handled) {
    return NextResponse.json({ ok: true });
  }

  await handleUserText(chatId, locale, text);

  // Always ack 200 — the reply was already sent via sendMessage above; a
  // non-200 here would just make Telegram redeliver the same update.
  return NextResponse.json({ ok: true });
}
