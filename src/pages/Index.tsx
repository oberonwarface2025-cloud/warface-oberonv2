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
// VipSection desativado temporariamente
// import VipSection from "@/components/VipSection";
import YouTubeSection from "@/components/YouTubeSection";
import FaqSection from "@/components/FaqSection";
import Footer from "@/components/Footer";
import WarfareLayout from "@/components/layouts/WarfareLayout";
import EsportsLayout from "@/components/layouts/EsportsLayout";
import MigrationBanner from "@/components/MigrationBanner";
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

  // E-sports theme with new gaming layout
  if (theme === "esports") {
    return (
      <div className="min-h-screen">
        <EsportsLayout />
        <main>
          <DownloadSection />
          <FeaturedWeaponsSection />
          <WeaponVotingSection />
          {/* VipSection desativado */}
          <YouTubeSection />
          <NewsSection />
          <UpdatesSection />
          <StaffSection />
          <CommunitySection />
          <ClanRankingSection />
          <FaqSection />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <HeroSection />
        <MigrationBanner />
        <DownloadSection />
        <FeaturedWeaponsSection />
        <WeaponVotingSection />
        {/* VipSection desativado */}
        <YouTubeSection />
        <NewsSection />
        <UpdatesSection />
        <StaffSection />
        <CommunitySection />
        <ClanRankingSection />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
