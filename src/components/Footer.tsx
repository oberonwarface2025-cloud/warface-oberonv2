import { Facebook, Twitter, Instagram, Youtube } from "lucide-react";

const Footer = () => {
  return (
    <footer className="border-t border-border/50 bg-secondary/30 py-12">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div>
            <h3 className="font-bold text-xl mb-4 text-primary">WARFACE OBERON</h3>
            <p className="text-sm text-muted-foreground">
              O melhor FPS tático multiplayer. Junte-se a milhões de jogadores no campo de batalha.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Jogo</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a href="#download" className="hover:text-primary transition-colors">
                  Download
                </a>
              </li>
              <li>
                <a href="#news" className="hover:text-primary transition-colors">
                  Notícias
                </a>
              </li>
              <li>
                <a href="#updates" className="hover:text-primary transition-colors">
                  Atualizações
                </a>
              </li>
              <li>
                <a href="#community" className="hover:text-primary transition-colors">
                  Comunidade
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Suporte</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a href="#" className="hover:text-primary transition-colors">
                  FAQ
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-primary transition-colors">
                  Guias
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-primary transition-colors">
                  Contato
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-primary transition-colors">
                  Relatar Bug
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Redes Sociais</h4>
            <div className="flex gap-4">
              <a
                href="#"
                className="w-10 h-10 rounded-full bg-muted hover:bg-primary transition-colors flex items-center justify-center"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="#"
                className="w-10 h-10 rounded-full bg-muted hover:bg-primary transition-colors flex items-center justify-center"
              >
                <Twitter className="w-5 h-5" />
              </a>
              <a
                href="#"
                className="w-10 h-10 rounded-full bg-muted hover:bg-primary transition-colors flex items-center justify-center"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="#"
                className="w-10 h-10 rounded-full bg-muted hover:bg-primary transition-colors flex items-center justify-center"
              >
                <Youtube className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-border/50 pt-8 text-center text-sm text-muted-foreground">
          <p>© 2025 Warface Oberon. Todos os direitos reservados.</p>
          <p className="mt-2">
            <a href="#" className="hover:text-primary transition-colors">
              Termos de Uso
            </a>
            {" • "}
            <a href="#" className="hover:text-primary transition-colors">
              Política de Privacidade
            </a>
            {" • "}
            <a href="#" className="hover:text-primary transition-colors">
              EULA
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
