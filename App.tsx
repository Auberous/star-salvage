import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { colors } from './src/theme/colors';
import MenuScreen from './src/screens/MenuScreen';
import GameScreen from './src/screens/GameScreen';
import { Sector } from './src/types/game';

export default function App() {
  const [techPoints, setTechPoints] = useState(0);
  const [completedSectorIds, setCompletedSectorIds] = useState<Set<string>>(new Set());
  const [activeSector, setActiveSector] = useState<Sector | null>(null);

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <StatusBar style="light" />
        {activeSector ? (
          <GameScreen
            sector={activeSector}
            onExit={({ won, techPointsEarned }) => {
              if (won) {
                setTechPoints((prev) => prev + techPointsEarned);
                setCompletedSectorIds((prev) => new Set(prev).add(activeSector.id));
              }
              setActiveSector(null);
            }}
          />
        ) : (
          <MenuScreen
            techPoints={techPoints}
            completedSectorIds={completedSectorIds}
            onSelectSector={setActiveSector}
          />
        )}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
