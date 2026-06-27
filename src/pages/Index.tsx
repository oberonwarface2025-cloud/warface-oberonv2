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
import YouTubeSection from "@/components/YouTubeSection";
import FaqSection from "@/components/FaqSection";
import Footer from "@/components/Footer";
import WarfareLayout from "@/components/layouts/WarfareLayout";
import EsportsLayout from "@/components/layouts/EsportsLayout";
import CombatV2Layout from "@/components/layouts/CombatV2Layout";
import WarfaceLayout from "@/components/layouts/WarfaceLayout";
import WarfaceEvolutionLayout from "@/components/layouts/WarfaceEvolutionLayout";
import MigrationBanner from "@/components/MigrationBanner";
import { useTheme } from "@/contexts/ThemeContext";

const Index = () => {
  const { theme } = useTheme();
  
  if (theme === "warfare") {
    return (
      <div className="min-h-screen">
        <Header />
        <WarfareLayout />
        <Footer />
      </div>
    );
  }

  if (theme === "esports") {
    return (
      <div className="min-h-screen">
        <EsportsLayout />
        <main>
          <DownloadSection />
          <FeaturedWeaponsSection />
          <WeaponVotingSection />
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

  if (theme === "combat-v2") {
    return (
      <div className="min-h-screen overflow-x-hidden">
        <CombatV2Layout />
        <main>
          <MigrationBanner />
          <DownloadSection />
          <FeaturedWeaponsSection />
          <WeaponVotingSection />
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

  if (theme === "warface") {
    return (
      <div className="min-h-screen overflow-x-hidden">
        <WarfaceLayout />
        <main>
          <MigrationBanner />
          <DownloadSection />
          <FeaturedWeaponsSection />
          <WeaponVotingSection />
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

  if (theme === "warface-evolution") {
    return (
      <div className="min-h-screen overflow-x-hidden">
        <WarfaceEvolutionLayout />
        <main>
          <MigrationBanner />
          <DownloadSection />
          <FeaturedWeaponsSection />
          <WeaponVotingSection />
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
