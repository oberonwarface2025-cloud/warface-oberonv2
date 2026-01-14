import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import DownloadSection from "@/components/DownloadSection";
import FeaturedWeaponsSection from "@/components/FeaturedWeaponsSection";
import NewsSection from "@/components/NewsSection";
import UpdatesSection from "@/components/UpdatesSection";
import CommunitySection from "@/components/CommunitySection";
import ClanRankingSection from "@/components/ClanRankingSection";
import StaffSection from "@/components/StaffSection";
import WeaponVotingSection from "@/components/WeaponVotingSection";
import Footer from "@/components/Footer";
import WarfareLayout from "@/components/layouts/WarfareLayout";
import { useTheme } from "@/contexts/ThemeContext";

const Index = () => {
  const { theme } = useTheme();
  
  // Warfare theme uses completely different layout
  if (theme === "warfare") {
    return (
      <div className="min-h-screen">
        <Header />
        <WarfareLayout />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <HeroSection />
        <DownloadSection />
        <FeaturedWeaponsSection />
        <WeaponVotingSection />
        <NewsSection />
        <UpdatesSection />
        <StaffSection />
        <CommunitySection />
        <ClanRankingSection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
