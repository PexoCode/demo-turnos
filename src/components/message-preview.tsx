import { Mail, MessageCircle } from "lucide-react";
import type { Channel } from "@/db/schema";
import { cn } from "./ui";

/** Muestra un mensaje como le llegaría al cliente (simulado). */
export function MessagePreview({
  channel,
  body,
  time,
  to,
  className,
}: {
  channel: Channel;
  body: string;
  time?: string;
  to?: string;
  className?: string;
}) {
  if (channel === "whatsapp") {
    return (
      <div className={cn("overflow-hidden rounded-xl border border-linea", className)}>
        <div className="flex items-center gap-2 bg-[#075e54] px-3 py-2 text-xs text-white">
          <MessageCircle className="size-3.5" aria-hidden />
          <span className="font-medium">WhatsApp</span>
          {to && <span className="ml-auto opacity-80">a {to}</span>}
        </div>
        <div className="bg-[#efeae2] p-3">
          <div className="relative max-w-[92%] rounded-lg rounded-tl-none bg-white px-3 py-2 text-[13px] leading-relaxed shadow-sm">
            <p className="whitespace-pre-line">{renderBold(body)}</p>
            {time && <span className="mt-1 block text-right text-[10px] text-gris">{time}</span>}
          </div>
        </div>
      </div>
    );
  }
  const [subjectLine, ...rest] = body.split("\n");
  const subject = subjectLine.replace(/^Asunto:\s*/, "");
  return (
    <div className={cn("overflow-hidden rounded-xl border border-linea bg-white", className)}>
      <div className="flex items-center gap-2 border-b border-linea bg-papel px-3 py-2 text-xs">
        <Mail className="size-3.5 text-gris" aria-hidden />
        <span className="font-medium">Correo</span>
        {to && <span className="ml-auto truncate text-gris">a {to}</span>}
      </div>
      <div className="px-4 py-3 text-[13px] leading-relaxed">
        <p className="font-semibold">{subject}</p>
        <p className="mt-2 whitespace-pre-line text-tinta/85">{rest.join("\n").trim()}</p>
      </div>
    </div>
  );
}

function renderBold(text: string) {
  return text.split(/(\*[^*]+\*)/g).map((part, i) =>
    part.startsWith("*") && part.endsWith("*") ? <strong key={i}>{part.slice(1, -1)}</strong> : part,
  );
}
