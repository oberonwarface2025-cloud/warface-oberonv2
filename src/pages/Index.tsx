import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import DownloadSection from "@/components/DownloadSection";
import NewsSection from "@/components/NewsSection";
import UpdatesSection from "@/components/UpdatesSection";
import CommunitySection from "@/components/CommunitySection";
import ClanRankingSection from "@/components/ClanRankingSection";
import StaffSection from "@/components/StaffSection";
import RaffleSection from "@/components/RaffleSection";
import RafflePopup from "@/components/RafflePopup";
import WinnerNotification from "@/components/WinnerNotification";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <HeroSection />
        <DownloadSection />
        <RaffleSection />
        <NewsSection />
        <UpdatesSection />
        <StaffSection />
        <CommunitySection />
        <ClanRankingSection />
      </main>
      <Footer />
      
      {/* Popups */}
      <RafflePopup />
      <WinnerNotification />
    </div>
  );
};

export default Index;
