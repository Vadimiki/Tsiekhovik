import { useState, useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Header } from "@/components/Header";
import { CategorySidebar } from "@/components/CategorySidebar";
import { BottomNavigation } from "@/components/BottomNavigation";
import { ChatWidget } from "@/components/ChatWidget";
import { PWAInstallBanner } from "@/components/PWAInstallBanner";
import { NetworkStatus } from "@/components/NetworkStatus";
import { type MachineryChatContext } from "@/components/MachineryProactiveChat";
import { CatalogPage } from "@/pages/CatalogPage";
import { MachineryDetailPage } from "@/pages/MachineryDetailPage";
import { NewsPage } from "@/pages/NewsPage";
import { ServicesPage } from "@/pages/ServicesPage";
import ContactsPage from "@/pages/ContactsPage";
import ROICalculatorPage from "@/pages/ROICalculatorPage";
import { AdminPage } from "@/pages/AdminPage";
import { ProfilePage } from "@/pages/ProfilePage";
import ForumPage from "@/pages/ForumPage";
import ForumTopicPage from "@/pages/ForumTopicPage";
import ForumLoginPage from "@/pages/ForumLoginPage";
import ListingsPage from "@/pages/ListingsPage";
import ListingDetailPage from "@/pages/ListingDetailPage";
import CreateListingPage from "@/pages/CreateListingPage";
import MyListingsPage from "@/pages/MyListingsPage";
import NotFound from "@/pages/not-found";

function Router({ selectedCategoryId, onChatOpen }: { selectedCategoryId: string | null; onChatOpen: (machineryContext?: MachineryChatContext) => void }) {
  return (
    <Switch>
      <Route path="/">
        <CatalogPage selectedCategoryId={selectedCategoryId} />
      </Route>
      <Route path="/machinery/:id">
        <MachineryDetailPage onChatOpen={onChatOpen} />
      </Route>
      <Route path="/profile">
        <ProfilePage />
      </Route>
      <Route path="/news">
        <NewsPage />
      </Route>
      <Route path="/services">
        <ServicesPage />
      </Route>
      <Route path="/contacts">
        <ContactsPage />
      </Route>
      <Route path="/roi-calculator">
        <ROICalculatorPage />
      </Route>
      <Route path="/forum/login" component={ForumLoginPage} />
      <Route path="/forum" component={ForumPage} />
      <Route path="/forum/:id" component={ForumTopicPage} />
      <Route path="/listings" component={ListingsPage} />
      <Route path="/listings/:id" component={ListingDetailPage} />
      <Route path="/create-listing" component={CreateListingPage} />
      <Route path="/my-listings" component={MyListingsPage} />
      <Route path="/admin">
        <AdminPage />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [machineryContext, setMachineryContext] = useState<MachineryChatContext | null>(null);
  const [location] = useLocation();

  // Reset category selection when navigating to homepage
  useEffect(() => {
    if (location === "/") {
      setSelectedCategoryId(null);
    }
  }, [location]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="flex flex-col h-screen bg-background text-foreground">
          <NetworkStatus />
          <PWAInstallBanner />
          <Header
            onChatOpen={() => {
              setMachineryContext(null); // Clear context for general chat
              setChatOpen(true);
            }}
            onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
          />

          <div className="flex flex-1 overflow-hidden">
            <CategorySidebar
              selectedCategoryId={selectedCategoryId}
              onCategorySelect={setSelectedCategoryId}
              isOpen={sidebarOpen}
              onClose={() => setSidebarOpen(false)}
            />

            <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
              <Router 
                selectedCategoryId={selectedCategoryId} 
                onChatOpen={(context) => {
                  setMachineryContext(context || null);
                  setChatOpen(true);
                }} 
              />
            </main>
          </div>

          <BottomNavigation />
          <ChatWidget 
            isOpen={chatOpen} 
            onClose={() => {
              setChatOpen(false);
              setMachineryContext(null); // Clear context when closing chat
            }} 
            machineryContext={machineryContext}
          />
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
