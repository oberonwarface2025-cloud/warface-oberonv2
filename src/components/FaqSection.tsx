import { useState } from "react";
import { HelpCircle, ChevronDown } from "lucide-react";

const faqs = [
  {
    question: "O que é o Project Oberon?",
    answer: "O Project Oberon é um servidor FPS tático brasileiro gratuito baseado no universo Warface. Oferecemos armas exclusivas, sorteios de CASH, planos VIP e uma comunidade ativa de jogadores.",
  },
  {
    question: "Como faço para baixar e instalar o jogo?",
    answer: "Basta clicar no botão de Download na página inicial, baixar o instalador e seguir as instruções de instalação. O jogo é totalmente gratuito e compatível com Windows 10 64-bit ou superior.",
  },
  {
    question: "Quais são os requisitos mínimos para jogar?",
    answer: "Os requisitos mínimos são: Windows 10 64-bit, processador Intel Core i3-530 ou equivalente, 4 GB de RAM e placa de vídeo GeForce 250 GTS ou superior.",
  },
  {
    question: "Como funciona o sistema de CASH e GP?",
    answer: "CASH e GP são as moedas do jogo. Você pode adquirir CASH através da nossa loja com planos acessíveis via PIX, e GP é ganho jogando. Com essas moedas você desbloqueia armas e itens exclusivos.",
  },
  {
    question: "O que são os planos VIP?",
    answer: "Os planos VIP oferecem benefícios exclusivos como armas permanentes, CASH bônus, GP extra e acesso a conteúdo especial. Temos diferentes níveis de VIP para atender todos os jogadores.",
  },
  {
    question: "Como participar dos sorteios de CASH?",
    answer: "Os sorteios são anunciados na nossa página de Sorteios. Basta estar registrado no site, ter o nick confirmado e seguir as regras de participação de cada sorteio.",
  },
  {
    question: "O jogo é seguro? Posso ser banido?",
    answer: "Sim, o jogo é seguro. Temos uma equipe de moderação ativa que monitora o servidor. Jogadores que usam hacks, cheats ou violam as regras são banidos. Confira nossa lista de bans e o EULA para mais detalhes.",
  },
  {
    question: "Como entro em contato com o suporte?",
    answer: "Você pode usar nosso chat de suporte no canto inferior direito do site, ou entrar em contato através do nosso Discord. Nossa equipe está disponível para ajudar com qualquer problema.",
  },
];

const FaqSection = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (i: number) => setOpenIndex(openIndex === i ? null : i);

  // JSON-LD structured data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <section className="py-16 bg-background border-t border-border/30">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="container mx-auto px-4 max-w-3xl">
        <h2 className="text-2xl font-bold flex items-center gap-3 mb-8 justify-center">
          <HelpCircle className="w-6 h-6 text-primary" />
          Perguntas Frequentes
        </h2>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="border border-border/50 rounded-lg overflow-hidden bg-card/50 hover:border-primary/30 transition-colors"
            >
              <button
                onClick={() => toggle(i)}
                className="w-full flex items-center justify-between p-4 text-left font-medium text-sm gap-3"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                    openIndex === i ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openIndex === i && (
                <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FaqSection;
