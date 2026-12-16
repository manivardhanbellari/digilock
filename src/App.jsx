import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import DialogHost from "./components/DialogHost";
import Layout, { PageFallback } from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { PreferencesProvider } from "./context/PreferencesContext";

// Each page loads only when it is first opened, so the first visit is fast.
const named = (loader, name) => lazy(() => loader().then((module) => ({ default: module[name] })));
const importEmailLinks = () => import("./pages/EmailLinks");
const importPublicPages = () => import("./pages/PublicPages");
const importDocumentForm = () => import("./pages/DocumentForm");

const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = named(importEmailLinks, "ForgotPassword");
const ResetPassword = named(importEmailLinks, "ResetPassword");
const VerifyEmail = named(importEmailLinks, "VerifyEmail");
const SharedDocument = named(importPublicPages, "SharedDocument");
const EmergencyCard = named(importPublicPages, "EmergencyCard");
const OfflineDocuments = named(importPublicPages, "OfflineDocuments");
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Documents = lazy(() => import("./pages/Documents"));
const DocumentForm = lazy(importDocumentForm);
const EditDocument = named(importDocumentForm, "EditDocument");
const DocumentDetails = lazy(() => import("./pages/DocumentDetails"));
const Checklists = lazy(() => import("./pages/Checklists"));
const Emergency = lazy(() => import("./pages/Emergency"));
const ShareDocument = lazy(() => import("./pages/ShareDocument"));
const DocumentMindmapPage = lazy(() => import("./pages/DocumentMindmapPage"));
const ConsentRequests = lazy(() => import("./pages/ConsentRequests"));
const CreateRequest = lazy(() => import("./pages/CreateRequest"));
const AccessHistory = lazy(() => import("./pages/AccessHistory"));
const LifeEvents = lazy(() => import("./pages/LifeEvents"));
const AddLifeEvent = lazy(() => import("./pages/AddLifeEvent"));
const FamilyGroup = lazy(() => import("./pages/FamilyGroup"));
const Reminders = lazy(() => import("./pages/Reminders"));
const LifeGraph = lazy(() => import("./pages/LifeGraph"));
const Settings = lazy(() => import("./pages/Settings"));
const Assistant = lazy(() => import("./pages/Assistant"));
const Onboarding = lazy(() => import("./pages/Onboarding"));

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <LanguageProvider>
          <BrowserRouter>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/s" element={<SharedDocument />} />
                <Route path="/card" element={<EmergencyCard />} />
                <Route path="/offline" element={<OfflineDocuments />} />
                <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
                <Route
                  element={
                    <ProtectedRoute>
                      <Layout />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/documents" element={<Documents />} />
                  <Route path="/documents/add" element={<DocumentForm />} />
                  <Route path="/documents/:id" element={<DocumentDetails />} />
                  <Route path="/documents/:id/edit" element={<EditDocument />} />
                  <Route path="/checklists" element={<Checklists />} />
                  <Route path="/emergency" element={<Emergency />} />
                  <Route path="/share/:id" element={<ShareDocument />} />
                  <Route path="/mindmap" element={<DocumentMindmapPage />} />
                  <Route path="/consents" element={<ConsentRequests />} />
                  <Route path="/requests/new" element={<CreateRequest />} />
                  <Route path="/history" element={<AccessHistory />} />
                  <Route path="/life-events" element={<LifeEvents />} />
                  <Route path="/life-events/add" element={<AddLifeEvent />} />
                  <Route path="/life-events/:id/edit" element={<AddLifeEvent />} />
                  <Route path="/family" element={<FamilyGroup />} />
                  <Route path="/reminders" element={<Reminders />} />
                  <Route path="/life-graph" element={<LifeGraph />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/assistant" element={<Assistant />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
            <DialogHost />
          </BrowserRouter>
        </LanguageProvider>
      </AuthProvider>
    </PreferencesProvider>
  );
}
