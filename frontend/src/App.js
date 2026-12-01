import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Layout from "./components/Layout";
import Cvln404Game from "./components/Cvln404Game";

// Console pages offered as destinations by the 404 mini-game.
const CVLN_404_ROUTES = ["/", "/workbench", "/ecosystem", "/registry", "/contracts", "/adapters", "/agents", "/decisions",
  "/evidence", "/notarizations", "/knowledge", "/brain", "/finance", "/people", "/legal", "/ops", "/feedback"];
import Login from "./pages/Login";
import CommandCenter from "./pages/CommandCenter";
import Workbench from "./pages/Workbench";
import PeopleOS from "./pages/PeopleOS";
import FinanceOS from "./pages/FinanceOS";
import FinanceLoop from "./pages/FinanceLoop";
import PeopleLoop from "./pages/PeopleLoop";
import AdaptiveRuntime from "./pages/AdaptiveRuntime";
import LearningProposals from "./pages/LearningProposals";
import LegalOS from "./pages/LegalOS";
import OpsOS from "./pages/OpsOS";
import KnowledgeOS from "./pages/KnowledgeOS";
import Ecosystem from "./pages/Ecosystem";
import Registry from "./pages/Registry";
import Contracts from "./pages/Contracts";
import Adapters from "./pages/Adapters";
import AgentFactory from "./pages/AgentFactory";
import DecisionSystem from "./pages/DecisionSystem";
import EvidenceAudit from "./pages/EvidenceAudit";
import Notarizations from "./pages/Notarizations";
import WeeklyReport from "./pages/WeeklyReport";
import Feedback from "./pages/Feedback";
import MetaPublic from "./pages/MetaPublic";
import MetaCommercial from "./pages/MetaCommercial";
import AuditPublic from "./pages/AuditPublic";
import CVLBrain from "./pages/CVLBrain";
import "./App.css";

function Gate({ children }) {
  const { user } = useAuth();
  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#08090C]">
        <div className="label-cap text-white/50">Chargement OS…</div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/public" element={<MetaPublic />} />
          <Route path="/commercial" element={<MetaCommercial />} />
          <Route path="/audit" element={<AuditPublic />} />
          <Route
            element={
              <Gate>
                <Layout />
              </Gate>
            }
          >
            <Route path="/" element={<CommandCenter />} />
            <Route path="/workbench" element={<Workbench />} />
            <Route path="/people" element={<PeopleOS />} />
            <Route path="/finance" element={<FinanceOS />} />
            <Route path="/finance-loop" element={<FinanceLoop />} />
            <Route path="/people-loop" element={<PeopleLoop />} />
            <Route path="/runtime" element={<AdaptiveRuntime />} />
            <Route path="/learning" element={<LearningProposals />} />
            <Route path="/legal" element={<LegalOS />} />
            <Route path="/ops" element={<OpsOS />} />
            <Route path="/knowledge" element={<KnowledgeOS />} />
            <Route path="/ecosystem" element={<Ecosystem />} />
            <Route path="/registry" element={<Registry />} />
            <Route path="/contracts" element={<Contracts />} />
            <Route path="/adapters" element={<Adapters />} />
            <Route path="/agents" element={<AgentFactory />} />
            <Route path="/decisions" element={<DecisionSystem />} />
            <Route path="/evidence" element={<EvidenceAudit />} />
            <Route path="/notarizations" element={<Notarizations />} />
            <Route path="/weekly-report" element={<WeeklyReport />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/brain" element={<CVLBrain />} />
          </Route>
          {/* Unknown address: the CVLN 404 mini-game (public/cvln-404.js); before, an unknown address showed nothing */}
          <Route path="*" element={<Cvln404Game app="meta-cvln" routes={CVLN_404_ROUTES} home="/"
            health={`${process.env.REACT_APP_BACKEND_URL || ""}/api/`} logo={`${process.env.PUBLIC_URL || ""}/cvln-404-logo.svg`} />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
