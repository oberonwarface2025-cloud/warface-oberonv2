import { createContext, useContext, useState, ReactNode } from "react";

type Language = "pt" | "en";

const translations: Record<string, { pt: string; en: string }> = {
  // Header / Nav
  "nav.home": { pt: "Início", en: "Home" },
  "nav.download": { pt: "Download", en: "Download" },
  "nav.news": { pt: "Notícias", en: "News" },
  "nav.shop": { pt: "Loja VIP", en: "VIP Shop" },
  "nav.bans": { pt: "Banidos", en: "Bans" },
  "nav.weapons": { pt: "Armas", en: "Weapons" },
  "nav.raffles": { pt: "Sorteios", en: "Raffles" },
  "nav.updates": { pt: "Atualizações", en: "Updates" },
  "nav.community": { pt: "Comunidade", en: "Community" },
  "nav.clans": { pt: "Ranking Clãs", en: "Clan Ranking" },
  "nav.more": { pt: "Mais", en: "More" },
  "nav.download_btn": { pt: "BAIXAR", en: "DOWNLOAD" },
  "nav.login": { pt: "Entrar", en: "Login" },
  "nav.logout": { pt: "Sair", en: "Logout" },
  "nav.admin": { pt: "Admin", en: "Admin" },
  "nav.vip_area": { pt: "Área VIP", en: "VIP Area" },
  "nav.server": { pt: "Servidor", en: "Server" },
  "nav.online": { pt: "Online", en: "Online" },
  "nav.offline": { pt: "Offline", en: "Offline" },
  "nav.online_suffix": { pt: "online", en: "online" },

  // Hero Section
  "hero.intense_combat": { pt: "Combate Intenso", en: "Intense Combat" },
  "hero.desc_futurista": { pt: "Mergulhe em combates futurísticos com armamento de última geração. A evolução do FPS começa aqui.", en: "Dive into futuristic combat with cutting-edge weaponry. The evolution of FPS starts here." },
  "hero.desc_default": { pt: "Entre na batalha mais intensa do mundo FPS. Combate tático, armas personalizáveis e mapas épicos te esperam.", en: "Enter the most intense FPS battle. Tactical combat, customizable weapons and epic maps await you." },
  "hero.enlist": { pt: "ALISTAR-SE AGORA", en: "ENLIST NOW" },
  "hero.trailer": { pt: "VER TRAILER", en: "WATCH TRAILER" },
  "hero.stats_title_futurista": { pt: "◈ ESTATÍSTICAS EM TEMPO REAL", en: "◈ REAL-TIME STATISTICS" },
  "hero.stats_title_default": { pt: "// ESTATÍSTICAS DE COMBATE", en: "// COMBAT STATISTICS" },
  "hero.active_players": { pt: "JOGADORES ATIVOS", en: "ACTIVE PLAYERS" },
  "hero.unique_weapons": { pt: "ARMAS ÚNICAS", en: "UNIQUE WEAPONS" },
  "hero.epic_maps": { pt: "MAPAS ÉPICOS", en: "EPIC MAPS" },
  "hero.servers_online": { pt: "SERVIDORES ONLINE", en: "SERVERS ONLINE" },

  // Download Section
  "download.system": { pt: "// SISTEMA DE DOWNLOAD", en: "// DOWNLOAD SYSTEM" },
  "download.title_combat": { pt: "BAIXAR CLIENTE", en: "DOWNLOAD CLIENT" },
  "download.title_prefix": { pt: "Baixe ", en: "Download " },
  "download.desc_combat": { pt: "> Iniciando download do cliente. Aguarde confirmação do servidor...", en: "> Initiating client download. Awaiting server confirmation..." },
  "download.desc_default": { pt: "Comece sua jornada agora mesmo. Download gratuito e instalação simples.", en: "Start your journey now. Free download and simple installation." },
  "download.version": { pt: "Versão", en: "Version" },
  "download.features_combat": { pt: "CONTEÚDO INCLUSO:", en: "INCLUDED CONTENT:" },
  "download.features_default": { pt: "Recursos Inclusos", en: "Included Features" },
  "download.requirements_combat": { pt: "REQUISITOS MÍNIMOS:", en: "MINIMUM REQUIREMENTS:" },
  "download.requirements_default": { pt: "Requisitos Mínimos", en: "Minimum Requirements" },
  "download.start_combat": { pt: ">> INICIAR DOWNLOAD", en: ">> START DOWNLOAD" },
  "download.start_default": { pt: "Baixar Oberon Project", en: "Download Oberon Project" },
  "download.restricted_combat": { pt: ">> ACESSO RESTRITO", en: ">> RESTRICTED ACCESS" },
  "download.restricted_default": { pt: "Download Disponível para Membros", en: "Download Available for Members" },
  "download.auth_combat": { pt: "> ERRO: Autenticação necessária. Faça login para continuar...", en: "> ERROR: Authentication required. Please login to continue..." },
  "download.auth_default": { pt: "Faça login ou crie uma conta para baixar o jogo.", en: "Login or create an account to download the game." },
  "download.login_combat": { pt: ">> FAZER LOGIN", en: ">> LOGIN" },
  "download.login_default": { pt: "Fazer Login / Criar Conta", en: "Login / Create Account" },

  // News Section
  "news.section_title": { pt: "// NOTÍCIAS", en: "// NEWS" },
  "news.title_combat": { pt: "ÚLTIMAS NOTÍCIAS", en: "LATEST NEWS" },
  "news.title_prefix": { pt: "Últimas ", en: "Latest " },
  "news.title_suffix": { pt: "Notícias", en: "News" },
  "news.desc_combat": { pt: "> Transmissões recentes do comando. Mantenha-se informado, soldado.", en: "> Recent command transmissions. Stay informed, soldier." },
  "news.desc_default": { pt: "Fique por dentro de todas as novidades e atualizações", en: "Stay up to date with all news and updates" },

  // Community Section
  "community.section_title": { pt: "// COMUNIDADE", en: "// COMMUNITY" },
  "community.title_combat": { pt: "JUNTE-SE AO ESQUADRÃO", en: "JOIN THE SQUAD" },
  "community.title_prefix": { pt: "Junte-se à ", en: "Join the " },
  "community.title_suffix": { pt: "Comunidade", en: "Community" },
  "community.desc_combat": { pt: "> Conecte-se com seu esquadrão. Comunicação é essencial para a vitória.", en: "> Connect with your squad. Communication is key to victory." },
  "community.desc_default": { pt: "Conecte-se com milhares de jogadores e participe de eventos", en: "Connect with thousands of players and join events" },
  "community.recruit_combat": { pt: "// RECRUTAMENTO ABERTO", en: "// OPEN RECRUITMENT" },
  "community.recruit_default": { pt: "Quer fazer parte da equipe?", en: "Want to join the team?" },
  "community.recruit_desc_combat": { pt: "> Estamos recrutando operadores de elite. Moderadores e criadores de conteúdo.", en: "> Recruiting elite operators. Moderators and content creators." },
  "community.recruit_desc_default": { pt: "Estamos sempre procurando por moderadores e criadores de conteúdo.", en: "We're always looking for moderators and content creators." },
  "community.apply_combat": { pt: ">> CANDIDATAR-SE", en: ">> APPLY NOW" },
  "community.apply_default": { pt: "Candidate-se Agora", en: "Apply Now" },

  // Clan Ranking
  "clans.loading": { pt: "Carregando ranking...", en: "Loading ranking..." },
  "clans.title_prefix": { pt: "RANKING ", en: "GLOBAL " },
  "clans.title_suffix": { pt: "GLOBAL", en: "RANKING" },
  "clans.desc": { pt: "Os 10 melhores clãs do Oberon Project. Batalhe, vença e conquiste sua posição!", en: "Top 10 clans in Oberon Project. Fight, win and claim your position!" },
  "clans.position": { pt: "Posição", en: "Position" },
  "clans.clan": { pt: "Clã", en: "Clan" },
  "clans.leader": { pt: "Líder", en: "Leader" },
  "clans.points": { pt: "Pontos", en: "Points" },
  "clans.members": { pt: "Membros", en: "Members" },
  "clans.cta": { pt: "Crie seu clã e dispute o topo do ranking!", en: "Create your clan and compete for the top of the ranking!" },

  // Updates Section
  "updates.section_title": { pt: "// ATUALIZAÇÕES", en: "// UPDATES" },
  "updates.title_combat": { pt: "NOTAS DE PATCH", en: "PATCH NOTES" },
  "updates.title_prefix": { pt: "Atualizações", en: "Updates" },
  "updates.title_suffix": { pt: " Recentes", en: " Recent" },
  "updates.desc_combat": { pt: "> Registro de modificações do sistema. Todas as versões documentadas.", en: "> System modification log. All versions documented." },
  "updates.desc_default": { pt: "Confira o histórico completo de patches e atualizações", en: "Check the complete history of patches and updates" },
  "updates.released": { pt: "LANÇADO: ", en: "RELEASED: " },

  // Staff Section
  "staff.title_prefix": { pt: "NOSSA ", en: "OUR " },
  "staff.title_suffix": { pt: "EQUIPE", en: "TEAM" },
  "staff.desc": { pt: "Conheça os responsáveis por manter o servidor funcionando", en: "Meet the people who keep the server running" },

  // Featured Weapons
  "featured.title": { pt: "Novidades na Loja", en: "Shop Highlights" },
  "featured.desc": { pt: "Confira as armas mais recentes disponíveis na loja do jogo", en: "Check out the latest weapons available in the game shop" },
  "featured.no_image": { pt: "Sem imagem", en: "No image" },
  "featured.cat_Assault": { pt: "Fuzileiro", en: "Assault" },
  "featured.cat_SMG": { pt: "SMG", en: "SMG" },
  "featured.cat_Sniper": { pt: "Sniper", en: "Sniper" },
  "featured.cat_Shotgun": { pt: "Escopeta", en: "Shotgun" },
  "featured.cat_LMG": { pt: "Metralhadora", en: "LMG" },
  "featured.cat_Pistol": { pt: "Pistola", en: "Pistol" },
  "featured.cat_Knife": { pt: "Faca", en: "Knife" },
  "featured.cat_Grenade": { pt: "Granada", en: "Grenade" },
  "featured.cat_Other": { pt: "Outros", en: "Other" },

  // VIP Section
  "vip.exclusive": { pt: "EXCLUSIVO", en: "EXCLUSIVE" },
  "vip.become_vip": { pt: "TORNE-SE VIP", en: "BECOME VIP" },
  "vip.desc": { pt: "Seja um patrocinador e desbloqueie benefícios exclusivos todos os meses", en: "Become a sponsor and unlock exclusive benefits every month" },
  "vip.monthly_pins": { pt: "PINs Mensais", en: "Monthly PINs" },
  "vip.monthly_pins_desc": { pt: "Cash, Crown e GP todo mês", en: "Cash, Crown and GP every month" },
  "vip.permanent_weapons": { pt: "Armas Permanentes", en: "Permanent Weapons" },
  "vip.permanent_weapons_desc": { pt: "Escolha suas armas exclusivas", en: "Choose your exclusive weapons" },
  "vip.vip_status": { pt: "Status VIP", en: "VIP Status" },
  "vip.vip_status_desc": { pt: "Destaque na comunidade", en: "Stand out in the community" },
  "vip.see_plan": { pt: "Ver Plano Patrocinador", en: "See Sponsor Plan" },
  "vip.active_sponsor": { pt: "PATROCINADOR ATIVO", en: "ACTIVE SPONSOR" },
  "vip.your_area": { pt: "SUA ÁREA VIP", en: "YOUR VIP AREA" },
  "vip.active": { pt: "Ativo", en: "Active" },
  "vip.panel": { pt: "Painel VIP", en: "VIP Panel" },
  "vip.time_remaining": { pt: "Tempo Restante", en: "Time Remaining" },
  "vip.renew_now": { pt: "Renovar Agora - Expira em", en: "Renew Now - Expires in" },

  // Weapon Voting
  "voting.title": { pt: "Votação de Armas", en: "Weapon Voting" },
  "voting.desc": { pt: "Vote em 1 arma por classe! As mais votadas serão adicionadas ao jogo.", en: "Vote for 1 weapon per class! The most voted will be added to the game." },
  "voting.open": { pt: "Aberta", en: "Open" },
  "voting.votes": { pt: "Votos", en: "Votes" },
  "voting.not_voted": { pt: "Não votou", en: "Not voted" },
  "voting.search": { pt: "Buscar arma...", en: "Search weapon..." },
  "voting.no_weapons": { pt: "Nenhuma arma encontrada nesta categoria", en: "No weapons found in this category" },
  "voting.login_required": { pt: "Faça login para participar da votação", en: "Login to participate in voting" },
  "voting.closed_sessions": { pt: "Votações Encerradas", en: "Closed Voting Sessions" },
  "voting.closed_at": { pt: "Encerrada em:", en: "Closed at:" },
  "voting.hide": { pt: "Ocultar", en: "Hide" },
  "voting.see_result": { pt: "Ver Resultado", en: "See Results" },
  "voting.login_error": { pt: "Você precisa estar logado para votar", en: "You need to be logged in to vote" },
  "voting.no_active": { pt: "Nenhuma votação ativa no momento", en: "No active voting session at the moment" },
  "voting.vote_removed": { pt: "Voto removido", en: "Vote removed" },
  "voting.vote_registered": { pt: "registrado!", en: "registered!" },
  "voting.vote_error": { pt: "Erro ao registrar voto", en: "Error registering vote" },
  "voting.results_error": { pt: "Erro ao carregar resultados", en: "Error loading results" },

  // Raffle Section
  "raffle.title": { pt: "Sorteios", en: "Raffles" },
  "raffle.desc": { pt: "Participe dos nossos sorteios e ganhe prêmios exclusivos!", en: "Join our raffles and win exclusive prizes!" },
  "raffle.active": { pt: "ATIVO", en: "ACTIVE" },
  "raffle.ended": { pt: "ENCERRADO", en: "ENDED" },
  "raffle.scheduled": { pt: "Agendado:", en: "Scheduled:" },
  "raffle.participate": { pt: "Participar", en: "Participate" },
  "raffle.see_winners": { pt: "Ver Vencedores", en: "See Winners" },
  "raffle.prizes": { pt: "Prêmios:", en: "Prizes:" },
  "raffle.participants": { pt: "participante", en: "participant" },
  "raffle.participants_plural": { pt: "participantes", en: "participants" },
  "raffle.already_participating": { pt: "Você já está participando!", en: "You are already participating!" },
  "raffle.stay_online": { pt: "Fique online no Discord no dia do sorteio", en: "Stay online on Discord on the draw day" },
  "raffle.requirements": { pt: "Requisitos:", en: "Requirements:" },
  "raffle.nick_required": { pt: "Nick do jogo cadastrado", en: "Game nick registered" },
  "raffle.discord_online": { pt: "Estar online no Discord no momento do sorteio", en: "Be online on Discord at the time of the draw" },
  "raffle.your_discord": { pt: "Seu Discord *", en: "Your Discord *" },
  "raffle.close": { pt: "Fechar", en: "Close" },
  "raffle.confirm": { pt: "Confirmar Participação", en: "Confirm Participation" },
  "raffle.submitting": { pt: "Participando...", en: "Participating..." },
  "raffle.no_winners": { pt: "Nenhum vencedor registrado", en: "No winners registered" },
  "raffle.winner": { pt: "Vencedor", en: "Winner" },
  "raffle.login_required": { pt: "Faça login para participar", en: "Login to participate" },
  "raffle.login_desc": { pt: "Você precisa estar logado para participar do sorteio", en: "You need to be logged in to participate in the raffle" },

  // Footer
  "footer.desc_combat": { pt: "// Sistema tático de combate multiplayer. Junte-se a milhões de operadores.", en: "// Tactical multiplayer combat system. Join millions of operators." },
  "footer.desc_default": { pt: "O melhor FPS tático multiplayer. Junte-se a milhões de jogadores no campo de batalha.", en: "The best tactical multiplayer FPS. Join millions of players on the battlefield." },
  "footer.nav_combat": { pt: "// NAVEGAÇÃO", en: "// NAVIGATION" },
  "footer.nav_default": { pt: "Jogo", en: "Game" },
  "footer.pages_combat": { pt: "// PÁGINAS", en: "// PAGES" },
  "footer.pages_default": { pt: "Páginas", en: "Pages" },
  "footer.social_combat": { pt: "// REDES SOCIAIS", en: "// SOCIAL MEDIA" },
  "footer.social_default": { pt: "Redes Sociais", en: "Social Media" },
  "footer.download": { pt: "Download", en: "Download" },
  "footer.news": { pt: "Notícias", en: "News" },
  "footer.updates": { pt: "Atualizações", en: "Updates" },
  "footer.community": { pt: "Comunidade", en: "Community" },
  "footer.shop": { pt: "Loja", en: "Shop" },
  "footer.ban_list": { pt: "Lista de Banidos", en: "Ban List" },
  "footer.rules": { pt: "Regras", en: "Rules" },
  "footer.support": { pt: "Suporte", en: "Support" },
  "footer.terms": { pt: "Termos de Uso", en: "Terms of Use" },
  "footer.privacy": { pt: "Política de Privacidade", en: "Privacy Policy" },
  "footer.disclaimer": { pt: "Oberon Project é um servidor privado de Warface. Todos os direitos do jogo original pertencem à My Games. Este projeto não é afiliado ou endossado oficialmente.", en: "Oberon Project is a private Warface server. All rights to the original game belong to My Games. This project is not officially affiliated or endorsed." },

  // Voting categories
  "cat.Médico": { pt: "Médico", en: "Medic" },
  "cat.Fuzileiro": { pt: "Fuzileiro", en: "Rifleman" },
  "cat.Engenheiro": { pt: "Engenheiro", en: "Engineer" },
  "cat.Sniper": { pt: "Sniper", en: "Sniper" },
  "cat.Pistola": { pt: "Pistola", en: "Pistol" },
  "cat.Faca": { pt: "Faca", en: "Knife" },
};

type TranslationKey = string;

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem("app-language");
    return (saved === "en" ? "en" : "pt") as Language;
  });

  const changeLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem("app-language", lang);
  };

  const t = (key: TranslationKey): string => {
    return translations[key]?.[language] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
