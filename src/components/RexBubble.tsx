import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import RexCharacter, { RexState } from './RexCharacter';

export default function RexBubble({ message, state = 'idle' }: { message: string; state?: RexState }) {
  return (
    <View style={styles.row}>
      <View style={styles.avatarWrap}>
        <RexCharacter state={state} size={44} />
      </View>
      <View style={styles.bubble}>
        <Text style={styles.name}>REX-42</Text>
        <Text style={styles.message}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  avatarWrap: {
    marginRight: 10,
  },
  bubble: {
    flex: 1,
    backgroundColor: colors.panel,
    borderColor: colors.panelBorder,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  name: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 2,
  },
  message: {
    color: colors.textPrimary,
    fontSize: 13,
  },
});
