import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import ApiService from '../services/api';

export default function JournalHomeScreen({ navigation }) {
  const [entries, setEntries] = useState([]);
  const [dailyPrompt, setDailyPrompt] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [entriesData, promptData] = await Promise.all([
        ApiService.getJournalEntries(),
        ApiService.getDailyPrompt(),
      ]);
      setEntries(entriesData);
      setDailyPrompt(promptData);
    } catch (error) {
      Alert.alert('Error', 'Failed to load data. Please try again.');
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'positive': return '#10b981';
      case 'negative': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const renderDailyPrompt = () => (
    <View style={styles.promptCard}>
      <View style={styles.promptHeader}>
        <Ionicons name="bulb-outline" size={20} color="#f59e0b" />
        <Text style={styles.promptTitle}>Today's Reflection</Text>
      </View>
      <Text style={styles.promptText}>{dailyPrompt?.prompt}</Text>
      <TouchableOpacity
        style={styles.promptButton}
        onPress={() => navigation.navigate('NewEntry', { prompt: dailyPrompt?.prompt })}
      >
        <Text style={styles.promptButtonText}>Start Writing</Text>
      </TouchableOpacity>
    </View>
  );

  const renderEntry = (entry) => (
    <TouchableOpacity
      key={entry.id}
      style={styles.entryCard}
      onPress={() => navigation.navigate('Conversation', { entryId: entry.id })}
    >
      <View style={styles.entryHeader}>
        <Text style={styles.entryTitle}>
          {entry.title || 'Untitled Entry'}
        </Text>
        <View style={styles.entryMeta}>
          <View
            style={[
              styles.sentimentDot,
              { backgroundColor: getSentimentColor(entry.sentimentLabel) },
            ]}
          />
          <Text style={styles.entryDate}>{formatDate(entry.timestamp)}</Text>
        </View>
      </View>
      <Text style={styles.entryPreview} numberOfLines={3}>
        {entry.content}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading your journal...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>मनन</Text>
        <TouchableOpacity
          style={styles.newEntryButton}
          onPress={() => navigation.navigate('NewEntry')}
        >
          <Ionicons name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Daily Prompt */}
        {dailyPrompt && renderDailyPrompt()}

        {/* Recent Entries */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Entries</Text>
          {entries.length > 0 ? (
            entries.map(renderEntry)
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="book-outline" size={48} color="#6b7280" />
              <Text style={styles.emptyText}>No entries yet</Text>
              <Text style={styles.emptySubtext}>
                Start your journaling journey today
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#1f2937',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '300',
    color: '#ffffff',
  },
  newEntryButton: {
    backgroundColor: '#8b5cf6',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111827',
  },
  loadingText: {
    color: '#9ca3af',
    fontSize: 16,
  },
  promptCard: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    padding: 20,
    marginVertical: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  promptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  promptTitle: {
    color: '#f59e0b',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  promptText: {
    color: '#e5e7eb',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  promptButton: {
    backgroundColor: '#8b5cf6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  promptButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  entryCard: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  entryTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 12,
  },
  entryMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sentimentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  entryDate: {
    color: '#9ca3af',
    fontSize: 12,
  },
  entryPreview: {
    color: '#d1d5db',
    fontSize: 14,
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#9ca3af',
    fontSize: 18,
    fontWeight: '500',
    marginTop: 16,
  },
  emptySubtext: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 4,
  },
});