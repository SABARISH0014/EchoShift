import { useCallback, useEffect, useRef, useState } from 'react';
import { GameplayView } from './components/GameplayView';
import { HowToPlay } from './components/HowToPlay';
import { LevelSelect } from './components/LevelSelect';
import { MainMenu } from './components/MainMenu';
import { AchievementsScreen, SettingsScreen } from './components/SettingsAndAchievements';
import { audioEngine } from './game/audio';
import { LEVELS } from './game/levels';
import {
  createDefaultProfile,
  loadProfile,
  recordLevelCompletion,
  saveProfile,
} from './game/storage';
import {
  AchievementId,
  GameSettings,
  GameState,
  LevelDef,
  PlayerProfile,
  ScreenId,
} from './game/types';

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const profileRef = useRef<PlayerProfile>(profile);
  profileRef.current = profile;

  const [screen, setScreen] = useState<ScreenId>('MENU');
  const [inGameHelpOpen, setInGameHelpOpen] = useState(false);
  const [activeLevelId, setActiveLevelId] = useState<number>(() =>
    Math.min(LEVELS.length, loadProfile().unlockedLevel)
  );

  // Sync Web Audio configuration whenever settings change
  useEffect(() => {
    audioEngine.configure(profile.settings.sfxEnabled, profile.settings.ambientEnabled);
  }, [profile.settings.sfxEnabled, profile.settings.ambientEnabled]);

  const navigate = useCallback((next: ScreenId) => {
    audioEngine.unlockFromGesture();
    audioEngine.playUiClick();
    setInGameHelpOpen(false);
    setScreen(next);
  }, []);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    audioEngine.unlockFromGesture();
    const next: PlayerProfile = {
      ...profileRef.current,
      settings: { ...profileRef.current.settings, ...patch },
    };
    saveProfile(next);
    profileRef.current = next;
    setProfile(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    audioEngine.unlockFromGesture();
    const prev = profileRef.current;
    const currentlyMuted = !prev.settings.sfxEnabled && !prev.settings.ambientEnabled;
    const next: PlayerProfile = {
      ...prev,
      settings: {
        ...prev.settings,
        sfxEnabled: currentlyMuted ? true : false,
        ambientEnabled: currentlyMuted ? true : false,
      },
    };
    saveProfile(next);
    profileRef.current = next;
    setProfile(next);
  }, []);

  const handleToggleGhostPaths = useCallback(() => {
    updateSettings({ showGhostPaths: !profileRef.current.settings.showGhostPaths });
  }, [updateSettings]);

  const handleToggleView3D = useCallback(() => {
    audioEngine.playUiClick();
    updateSettings({ view3D: !profileRef.current.settings.view3D });
  }, [updateSettings]);

  const handleResetProgress = useCallback(() => {
    const fresh = createDefaultProfile();
    saveProfile(fresh);
    profileRef.current = fresh;
    setProfile(fresh);
    setActiveLevelId(1);
  }, []);

  const handleLaunchLevel = useCallback((levelId: number) => {
    audioEngine.unlockFromGesture();
    audioEngine.playUiClick();
    setInGameHelpOpen(false);
    setActiveLevelId(levelId);
    setScreen('PLAYING');
  }, []);

  const handlePlayFromMenu = useCallback(() => {
    const targetLevel = Math.min(LEVELS.length, Math.max(1, profileRef.current.unlockedLevel));
    handleLaunchLevel(targetLevel);
  }, [handleLaunchLevel]);

  const handleCompleteLevel = useCallback(
    (level: LevelDef, state: GameState, stars: number): AchievementId[] => {
      const result = recordLevelCompletion(profileRef.current, level, state, stars);
      profileRef.current = result.nextProfile;
      setProfile(result.nextProfile);
      return result.newlyUnlocked;
    },
    []
  );

  const activeLevel = LEVELS.find((l) => l.id === activeLevelId) ?? LEVELS[0];

  return (
    <div className={profile.settings.reducedMotion ? 'reduced-motion' : ''}>
      {screen === 'MENU' && (
        <MainMenu
          profile={profile}
          onPlay={handlePlayFromMenu}
          onNavigate={navigate}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'LEVELS' && (
        <LevelSelect
          profile={profile}
          onSelectLevel={handleLaunchLevel}
          onBack={() => navigate('MENU')}
        />
      )}

      {screen === 'HOW_TO_PLAY' && (
        <HowToPlay
          onBack={() => navigate('MENU')}
          onStartPlay={handlePlayFromMenu}
        />
      )}

      {screen === 'SETTINGS' && (
        <SettingsScreen
          settings={profile.settings}
          onUpdateSettings={updateSettings}
          onResetProgress={handleResetProgress}
          onBack={() => navigate('MENU')}
        />
      )}

      {screen === 'ACHIEVEMENTS' && (
        <AchievementsScreen
          profile={profile}
          onBack={() => navigate('MENU')}
        />
      )}

      {screen === 'PLAYING' && (
        <>
          <div className={inGameHelpOpen ? 'hidden' : 'block'}>
            <GameplayView
              level={activeLevel}
              profile={profile}
              onCompleteLevel={handleCompleteLevel}
              onNextLevel={() => handleLaunchLevel(Math.min(LEVELS.length, activeLevel.id + 1))}
              onSelectLevels={() => navigate('LEVELS')}
              onMainMenu={() => navigate('MENU')}
              onHowToPlay={() => {
                audioEngine.playUiClick();
                setInGameHelpOpen(true);
              }}
              onToggleMute={handleToggleMute}
              onToggleGhostPaths={handleToggleGhostPaths}
              onToggleView3D={handleToggleView3D}
            />
          </div>
          {inGameHelpOpen && (
            <HowToPlay
              onBack={() => {
                audioEngine.playUiClick();
                setInGameHelpOpen(false);
              }}
              onStartPlay={() => {
                audioEngine.playUiClick();
                setInGameHelpOpen(false);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
