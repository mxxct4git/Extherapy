import { Home } from "./pages/Home";
import { About } from "./pages/About";
import { Membership } from "./pages/Membership";
import { Knowledge } from "./pages/Knowledge";
import { Activities, ActivitiesPage } from "./pages/Activities";
import { Contact } from "./pages/Contact";
import { ExternalTherapies } from "./pages/ExternalTherapies";
import { MembershipApplication } from "./pages/MembershipApplication";
import { Login } from "./pages/Login";
import { AdminLayout } from "./pages/admin/AdminLayout";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminSettings } from "./pages/admin/AdminSettings";
import { AdminActivities } from "./pages/admin/AdminActivities";
import { AdminApplications } from "./pages/admin/AdminApplications";
import { PublicLayout } from "./components/PublicLayout";
import { RequireAdmin } from "./auth/RequireAdmin";
import { Toaster } from "./components/ui/toaster";
import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";

function ScrollToLocation() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      window.requestAnimationFrame(() => {
        document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
      });
      return;
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname, location.hash]);

  return null;
}

function HomePage() {
  return (
    <>
      <Home />
      <About />
      <Membership />
      <Knowledge />
      <Activities />
      <Contact />
    </>
  );
}

function App() {
  return (
    <>
      <ScrollToLocation />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/activities" element={<ActivitiesPage />} />
          <Route path="/knowledge/external-therapies" element={<ExternalTherapies />} />
          <Route path="/membership/apply" element={<MembershipApplication />} />
        </Route>
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="activities" element={<AdminActivities />} />
            <Route path="applications" element={<AdminApplications />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}

export default App;
