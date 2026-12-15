import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { PreferencesProvider } from "./context/PreferencesContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import DocumentForm, { EditDocument } from "./pages/DocumentForm";
import Checklists from "./pages/Checklists";
import Emergency from "./pages/Emergency";
import { ForgotPassword, ResetPassword, VerifyEmail } from "./pages/EmailLinks";
import { EmergencyCard, OfflineDocuments, SharedDocument } from "./pages/PublicPages";
import AddLifeEvent from "./pages/AddLifeEvent";
import AccessHistory from "./pages/AccessHistory";
import ConsentRequests from "./pages/ConsentRequests";
import CreateRequest from "./pages/CreateRequest";
import Dashboard from "./pages/Dashboard";
import DocumentDetails from "./pages/DocumentDetails";
import Documents from "./pages/Documents";
import DocumentMindmapPage from "./pages/DocumentMindmapPage";
import FamilyGroup from "./pages/FamilyGroup";
import Landing from "./pages/Landing";
import LifeEvents from "./pages/LifeEvents";
import LifeGraph from "./pages/LifeGraph";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Reminders from "./pages/Reminders";
import Settings from "./pages/Settings";
import ShareDocument from "./pages/ShareDocument";

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <LanguageProvider>
            <BrowserRouter>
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
                  <Route path="/family" element={<FamilyGroup />} />
                  <Route path="/reminders" element={<Reminders />} />
                  <Route path="/life-graph" element={<LifeGraph />} />
                  <Route path="/settings" element={<Settings />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
        </LanguageProvider>
      </AuthProvider>
    </PreferencesProvider>
  );
}
