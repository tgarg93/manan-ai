import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import ApiService from '../services/api';

const { width } = Dimensions.get('window');

export default function InsightsScreen() {
  const [insights, setInsights] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadInsights = async () => {
    try {
      const data = await ApiService.getInsights();
      setInsights(data);
    } catch (error) {
      console.error('Failed to load insights:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadInsights();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadInsights();
  };

  const getSentimentEmoji = (score) => {
    if (score >= 7) return '😊';
    if (score >= 5) return '😐';
    return '😔';
  };

  const getSentimentLabel = (score) => {
    if (score >= 7) return 'Positive';
    if (score >= 5) return 'Neutral';
    return 'Needs attention';
  };

  const getSentimentColor = (score) => {
    if (score >= 7) return '#10b981';
    if (score >= 5) return '#f59e0b';
    return '#ef4444';
  };

  const renderMetricCard = (title, value, subtitle, icon, color = '#8b5cf6') => (
    <View style={styles.metricCard}>
      <View style={styles.metricHeader}>
        <Ionicons name={icon} size={24} color={color} />
        <Text style={styles.metricTitle}>{title}</Text>
      </View>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      {subtitle && <Text style={styles.metricSubtitle}>{subtitle}</Text>}
    </View>
  );

  const renderEmotionBar = (emotion, count, maxCount) => {
    const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
    
    return (
      <View key={emotion} style={styles.emotionItem}>
        <Text style={styles.emotionLabel}>{emotion}</Text>
        <View style={styles.emotionBarContainer}>
          <View 
            style={[
              styles.emotionBar, 
              { width: `${percentage}%` }
            ]} 
          />
        </View>
        <Text style={styles.emotionCount}>{count}</Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading insights...</Text>
      </View>
    );
  }

  if (!insights) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="analytics-outline" size={64} color="#6b7280" />
        <Text style={styles.emptyText}>No insights available</Text>
        <Text style={styles.emptySubtext}>
          Start journaling to see your emotional patterns
        </Text>
      </View>
    );
  }

  const emotions = Object.entries(insights.emotionBreakdown || {});
  const maxEmotionCount = Math.max(...emotions.map(([, count]) => count), 1);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Insights</Text>
        <Text style={styles.headerSubtitle}>Your emotional journey</Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Overall Sentiment */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current Mood</Text>
          <View style={styles.sentimentCard}>
            <Text style={styles.sentimentEmoji}>
              {getSentimentEmoji(insights.averageSentiment)}
            </Text>
            <Text style={styles.sentimentScore}>
              {insights.averageSentiment.toFixed(1)}/10
            </Text>
            <Text style={[
              styles.sentimentLabel,
              { color: getSentimentColor(insights.averageSentiment) }
            ]}>
              {getSentimentLabel(insights.averageSentiment)}
            </Text>
          </View>
        </View>

        {/* Metrics Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Statistics</Text>
          <View style={styles.metricsGrid}>
            {renderMetricCard(
              'Total Entries',
              insights.totalEntries.toString(),
              'Lifetime journaling',
              'book',
              '#10b981'
            )}
            {renderMetricCard(
              'This Week',
              insights.totalEntries.toString(),
              'Keep it up!',
              'calendar',
              '#f59e0b'
            )}
          </View>
        </View>

        {/* Emotion Breakdown */}
        {emotions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Emotion Patterns</Text>
            <View style={styles.emotionsCard}>
              {emotions.map(([emotion, count]) =>
                renderEmotionBar(emotion, count, maxEmotionCount)
              )}
            </View>
          </View>
        )}

        {/* Insights Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Key Insights</Text>
          <View style={styles.insightCard}>
            <Text style={styles.insightText}>
              {insights.totalEntries > 0
                ? `You've been consistent with journaling! Your average sentiment score of ${insights.averageSentiment.toFixed(1)} shows ${getSentimentLabel(insights.averageSentiment).toLowerCase()} emotional patterns.`
                : 'Start journaling regularly to track your emotional patterns and gain insights into your mental well-being.'
              }
            </Text>
          </View>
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#1f2937',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#ffffff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111827',
    paddingHorizontal: 40,
  },
  emptyText: {
    color: '#9ca3af',
    fontSize: 18,
    fontWeight: '500',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  section: {
    marginVertical: 20,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  sentimentCard: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  sentimentEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  sentimentScore: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sentimentLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#1f2937',
    borderRadius: 12,
    padding: 16,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  metricTitle: {
    color: '#d1d5db',
    fontSize: 14,
    marginLeft: 8,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  metricSubtitle: {
    color: '#9ca3af',
    fontSize: 12,
  },
  emotionsCard: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    padding: 20,
  },
  emotionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  emotionLabel: {
    color: '#d1d5db',
    fontSize: 14,
    width: 80,
    textTransform: 'capitalize',
  },
  emotionBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#374151',
    borderRadius: 4,
    marginHorizontal: 12,
  },
  emotionBar: {
    height: '100%',
    backgroundColor: '#8b5cf6',
    borderRadius: 4,
  },
  emotionCount: {
    color: '#9ca3af',
    fontSize: 12,
    width: 20,
    textAlign: 'right',
  },
  insightCard: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#8b5cf6',
  },
  insightText: {
    color: '#e5e7eb',
    fontSize: 15,
    lineHeight: 22,
  },
});