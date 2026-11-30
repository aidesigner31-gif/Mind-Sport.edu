import React, { useState, useEffect } from 'react';
import { GameMode, LEDTheme, SoundSettings, AdminSettings } from './types';
import { MainMenu } from './components/MainMenu';
import { SinglePlayerGame } from './components/SinglePlayerGame';
import { TwoPlayerGame } from './components/TwoPlayerGame';
import { CompetitionMode } from './components/CompetitionMode';
import { TeacherDashboard } from './components/TeacherDashboard';
import { DeviceShowcase } from './components/DeviceShowcase';
import { SpeedDigitPlatform } from './components/speed-digit/SpeedDigitPlatform';
import { AppLoginGate } from './components/AppLoginGate';
import { isAppAuthenticated, setAppAuthenticated, getAppUserRole, UserRole } from './utils/appAuth';
import {
  getStoredAdminSettings,
  saveStoredAdminSettings,
  fetchRemoteAdminSettings,
  subscribeToRemoteAdminSettings,
  syncAdminSettingsToServer,
} from './utils/adminSettings';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => isAppAuthenticated());
  const [userRole, setUserRole] = useState<UserRole>(() => getAppUserRole());
  const [currentMode, setCurrentMode] = useState<GameMode>('main-menu');
  const [menuSection, setMenuSection] = useState<'root' | 'math'>('root');
  const [selectedTheme, setSelectedTheme] = useState<LEDTheme>('cyber-neon');
  const [soundSettings, setSoundSettings] = useState<SoundSettings>({
    masterVolume: 0.8,
    sfxVolume: 0.9,
    musicVolume: 0.3,
    narrationEnabled: true,
  });

  const [adminSettings, setAdminSettings] = useState<AdminSettings>(() => getStoredAdminSettings());

  // Listen for real-time admin speed changes broadcast from server to all connected devices
  useEffect(() => {
    const unsubscribe = subscribeToRemoteAdminSettings((remoteSettings) => {
      setAdminSettings(remoteSettings);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // Guarantee every device fetches latest speed when opened or when switching to any game/screen
  useEffect(() => {
    fetchRemoteAdminSettings().then((remote) => {
      if (remote) {
        setAdminSettings(remote);
      }
    });
  }, [currentMode]);

  const handleUpdateAdminSettings = async (newSettings: AdminSettings) => {
    setAdminSettings(newSettings);
    saveStoredAdminSettings(newSettings);
    await syncAdminSettingsToServer(newSettings);
  };

  const handleLoginSuccess = (role: UserRole) => {
    setIsAuthenticated(true);
    setUserRole(role);
    setMenuSection('root');
    if (role === 'admin') {
      setCurrentMode('teacher-dashboard');
    } else {
      setCurrentMode('main-menu');
    }
  };

  const handleLogout = () => {
    setAppAuthenticated(false);
    setIsAuthenticated(false);
    setUserRole('student');
    setMenuSection('root');
    setCurrentMode('main-menu');
  };

  // If user is not authenticated, show the Login Gate Lock Screen
  if (!isAuthenticated) {
    return <AppLoginGate onLoginSuccess={handleLoginSuccess} />;
  }

  // Dedicated full-viewport Speed Digit Interactive Mind Games Platform
  if (currentMode === 'speed-digit') {
    return (
      <SpeedDigitPlatform
        onBackToMindSport={() => {
          setMenuSection('root');
          setCurrentMode('main-menu');
        }}
      />
    );
  }

  return (
    <div
      className="relative w-full min-h-screen bg-[#080312] text-slate-100 font-sans selection:bg-pink-500 selection:text-white overflow-x-hidden flex flex-col justify-between"
      style={{ background: 'radial-gradient(circle at center, #1c0b36 0%, #080312 100%)' }}
    >
      {/* Frosted Glass Background Ambient Glowing Orbs */}
      <div className="fixed top-[-10%] left-[-10%] w-[40vw] h-[40vw] max-w-[500px] max-h-[500px] bg-pink-600/15 blur-[130px] rounded-full pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] max-w-[500px] max-h-[500px] bg-purple-600/15 blur-[130px] rounded-full pointer-events-none z-0" />

      {/* Decorative Arena Corner Accents */}
      <div className="fixed bottom-0 left-0 w-28 h-28 border-b-[20px] border-l-[20px] border-pink-500/10 pointer-events-none z-0 hidden sm:block" />
      <div className="fixed bottom-0 right-0 w-28 h-28 border-b-[20px] border-r-[20px] border-purple-500/10 pointer-events-none z-0 hidden sm:block" />

      {/* Side Hardware Labels */}
      <div className="hidden xl:flex fixed right-4 top-1/2 -translate-y-1/2 flex-col gap-32 pointer-events-none z-10 select-none">
        <div className="[writing-mode:vertical-rl] text-[10px] font-bold uppercase tracking-[0.5em] text-pink-400/30">
          SPEEDDIGITS MENTAL ARITHMETIC
        </div>
        <div className="[writing-mode:vertical-rl] text-[10px] font-bold uppercase tracking-[0.5em] text-purple-400/30">
          SYSTEM ACTIVE
        </div>
      </div>

      <div className="relative z-10 w-full flex-1 flex flex-col">
        {currentMode === 'main-menu' && (
          <MainMenu
            userRole={userRole}
            adminSettings={adminSettings}
            menuSection={menuSection}
            onChangeMenuSection={setMenuSection}
            onSelectMode={(mode) => setCurrentMode(mode)}
            selectedTheme={selectedTheme}
            onChangeTheme={(t) => setSelectedTheme(t)}
            soundSettings={soundSettings}
            onUpdateSound={(s) => setSoundSettings(s)}
            onLogout={handleLogout}
          />
        )}

        {currentMode === 'single-player' && (
          <SinglePlayerGame
            theme={selectedTheme}
            onBackToMenu={() => {
              setMenuSection('math');
              setCurrentMode('main-menu');
            }}
            adminSettings={adminSettings}
          />
        )}

        {currentMode === 'two-player' && (
          <TwoPlayerGame
            theme={selectedTheme}
            onBackToMenu={() => {
              setMenuSection('math');
              setCurrentMode('main-menu');
            }}
            adminSettings={adminSettings}
            onSwitchToCompetition={() => setCurrentMode('competition')}
          />
        )}

        {currentMode === 'competition' && (
          <CompetitionMode
            onBackToMenu={() => {
              setMenuSection('math');
              setCurrentMode('main-menu');
            }}
            adminSettings={adminSettings}
          />
        )}

        {currentMode === 'teacher-dashboard' && (
          <TeacherDashboard
            onBackToMenu={() => {
              setMenuSection('root');
              setCurrentMode('main-menu');
            }}
            adminSettings={adminSettings}
            onUpdateAdminSettings={handleUpdateAdminSettings}
          />
        )}

        {currentMode === 'device-showcase' && (
          <DeviceShowcase
            theme={selectedTheme}
            onChangeTheme={(t) => setSelectedTheme(t)}
            onBackToMenu={() => setCurrentMode('main-menu')}
          />
        )}
      </div>
    </div>
  );
}


