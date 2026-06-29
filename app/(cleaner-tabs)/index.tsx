import React from 'react';
import { SectionList, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { colors, fonts, shadow } from '@/constants/theme';

const DATA = [
  {
    title: 'Sunnyville Society',
    data: [{ id: 'job1', vehicleName: 'Honda Civic', slot: 'A-12', plate: 'KA01AB1234' }]
  },
  {
    title: 'Prestige Park',
    data: [{ id: 'job2', vehicleName: 'Hyundai Creta', slot: 'B-34', plate: 'KA05XY9876' }]
  }
];

export default function Tasks() {
  return (
    <Screen>
      <AppHeader title="Today's Tasks" />
      <SectionList
        sections={DATA}
        keyExtractor={(item) => item.id}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.header}>{title}</Text>
        )}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => router.push(`/job/${item.id}`)}>
            <Text style={styles.model}>{item.vehicleName}</Text>
            <Text style={styles.details}>{item.plate} • Slot {item.slot}</Text>
          </TouchableOpacity>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { 
    fontSize: 16, 
    fontFamily: fonts.semiBold, 
    marginVertical: 12, 
    paddingHorizontal: 16,
    color: colors.text
  },
  card: { 
    padding: 16, 
    marginHorizontal: 16, 
    marginBottom: 12, 
    backgroundColor: colors.surface, 
    borderRadius: 8, 
    ...shadow.card 
  },
  model: { 
    fontSize: 16, 
    fontFamily: fonts.semiBold,
    color: colors.text,
    marginBottom: 4
  },
  details: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.textMuted
  }
});
