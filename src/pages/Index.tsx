import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import DownloadSection from "@/components/DownloadSection";
import NewsSection from "@/components/NewsSection";
import UpdatesSection from "@/components/UpdatesSection";
import CommunitySection from "@/components/CommunitySection";
import ClanRankingSection from "@/components/ClanRankingSection";
import StaffSection from "@/components/StaffSection";
import RaffleSection from "@/components/RaffleSection";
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
    </div>
  );
};

export default Index;
