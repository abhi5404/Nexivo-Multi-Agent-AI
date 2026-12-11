import { signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "../../utils/firebase";
import { useDispatch } from "react-redux";
import { useEffect } from "react";
import { useRef } from "react";
import { useState } from "react";
import logOut from "../features/logOut";
import { setUserdata } from "../redux/userSlice";
import SideBar from "../components/SideBar";
import ChatArea from "../components/ChatArea";
import Artifact from "../components/Artifact";

const getInitialPanelSizes = () => {
  const savedSidebar = Number(localStorage.getItem("nexivo-sidebar-width"));
  const savedArtifact = Number(localStorage.getItem("nexivo-artifact-width"));
  let sidebar = Number.isFinite(savedSidebar) && savedSidebar >= 220 && savedSidebar <= 480
    ? savedSidebar
    : 270;
  let artifact = Number.isFinite(savedArtifact) && savedArtifact >= 300 && savedArtifact <= 720
    ? savedArtifact
    : 420;

  if (window.innerWidth > 1023 && sidebar + artifact > window.innerWidth - 360) {
    artifact = Math.min(artifact, window.innerWidth - 360 - 220);
    sidebar = Math.min(sidebar, window.innerWidth - 360 - artifact);
  }

  return { sidebar, artifact };
};

function Home() {
  const dispatch = useDispatch();
  const signingIn = useRef(false);
  const [isDarkMode, setIsDarkMode] = useState(
    () => localStorage.getItem("nexivo-theme") !== "light",
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => window.matchMedia("(max-width: 1023px)").matches,
  );
  const [mobileArtifactsOpen, setMobileArtifactsOpen] = useState(false);
  const [panelSizes, setPanelSizes] = useState(getInitialPanelSizes);

  const resizeSidebar = (width) => {
    setPanelSizes((current) => {
      const maxWidth =
        window.innerWidth <= 1023
          ? Math.min(480, window.innerWidth * 0.88)
          : Math.min(480, window.innerWidth - current.artifact - 360);
      return {
        ...current,
        sidebar: Math.max(220, Math.min(maxWidth, width)),
      };
    });
  };

  const resizeArtifact = (width) => {
    setPanelSizes((current) => {
      const maxWidth =
        window.innerWidth <= 1023
          ? Math.min(720, window.innerWidth * 0.94)
          : Math.min(720, window.innerWidth - current.sidebar - 360);
      return {
        ...current,
        artifact: Math.max(300, Math.min(maxWidth, width)),
      };
    });
  };

  const toggleSidebar = () => {
    setMobileArtifactsOpen(false);
    setSidebarCollapsed((collapsed) => !collapsed);
  };

  const openMobileArtifacts = () => {
    setSidebarCollapsed(true);
    setMobileArtifactsOpen(true);
  };

  const googleLogin = async () => {
    if (signingIn.current) return;

    signingIn.current = true;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Google Sign-In failed:", {
        code: error.code,
        message: error.message,
      });
    } finally {
      signingIn.current = false;
    }
  };

  const handleLogout = async () => {
    try {
      await logOut();
      await signOut(auth);
      dispatch(setUserdata(null));
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  useEffect(() => {
    localStorage.setItem("nexivo-theme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem("nexivo-sidebar-width", String(panelSizes.sidebar));
    localStorage.setItem("nexivo-artifact-width", String(panelSizes.artifact));
  }, [panelSizes]);

  useEffect(() => {
    const normalizePanelSizes = () => {
      if (window.innerWidth <= 1023) return;
      setPanelSizes((current) => {
        const maxArtifact = Math.max(
          300,
          Math.min(720, window.innerWidth - 360 - 220),
        );
        const artifact = Math.min(current.artifact, maxArtifact);
        const maxSidebar = Math.max(
          220,
          Math.min(480, window.innerWidth - 360 - artifact),
        );
        const sidebar = Math.min(current.sidebar, maxSidebar);
        if (sidebar === current.sidebar && artifact === current.artifact) {
          return current;
        }
        return { sidebar, artifact };
      });
    };

    window.addEventListener("resize", normalizePanelSizes);
    return () => window.removeEventListener("resize", normalizePanelSizes);
  }, []);

  return (
    <div
      className={`app-shell h-screen overflow-hidden ${
        isDarkMode ? "dark" : ""
      }`}
      data-theme={isDarkMode ? "dark" : "light"}
    >
      <div className="app-layout flex h-full min-w-0">
        <SideBar
          onLogin={googleLogin}
          onLogout={handleLogout}
          isDarkMode={isDarkMode}
          onToggleTheme={() => setIsDarkMode((currentMode) => !currentMode)}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          width={panelSizes.sidebar}
          artifactWidth={panelSizes.artifact}
          onResize={resizeSidebar}
        />
        <ChatArea
          onToggleSidebar={toggleSidebar}
          onOpenArtifacts={openMobileArtifacts}
        />
        <Artifact
          mobileOpen={mobileArtifactsOpen}
          onCloseMobile={() => setMobileArtifactsOpen(false)}
          width={panelSizes.artifact}
          sidebarWidth={panelSizes.sidebar}
          onResize={resizeArtifact}
        />
      </div>
    </div>
  );
}

export default Home;
