import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import ApiService from '../services/api';

export default function NewEntryScreen({ navigation, route }) {
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const initialPrompt = route.params?.prompt;

  useEffect(() => {
    if (initialPrompt) {
      setContent(initialPrompt + '\n\n');
    }
  }, [initialPrompt]);

  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant microphone permission to use voice recording.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
      Alert.alert('Error', 'Failed to start recording. Please try again.');
    }
  };

  const stopRecording = async () => {
    setIsRecording(false);
    setRecording(null);

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      
      // Note: In a real app, you'd send this audio to a speech-to-text service
      // For now, we'll show a placeholder message
      Alert.alert(
        'Voice Recording Complete',
        'Voice-to-text conversion would be implemented here. For now, please type your entry.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error stopping recording:', error);
    }
  };

  const handleVoicePress = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const saveEntry = async () => {
    if (!content.trim()) {
      Alert.alert('Empty Entry', 'Please write something before saving.');
      return;
    }

    setIsSaving(true);
    try {
      const entryData = {
        content: content.trim(),
        timestamp: selectedDate.toISOString(),
      };

      const newEntry = await ApiService.createJournalEntry(entryData);
      
      Alert.alert(
        'Entry Saved',
        'Your journal entry has been saved successfully!',
        [
          {
            text: 'View Entry',
            onPress: () => {
              navigation.replace('Conversation', { entryId: newEntry.id });
            },
          },
          {
            text: 'Continue Writing',
            style: 'cancel',
            onPress: () => {
              setContent('');
              setTitle('');
            },
          },
        ]
      );
    } catch (error) {
      console.error('Failed to save entry:', error);
      Alert.alert('Error', 'Failed to save your entry. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Entry</Text>
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          onPress={saveEntry}
          disabled={isSaving}
        >
          <Text style={styles.saveButtonText}>
            {isSaving ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
        {/* Date Display */}
        <View style={styles.dateContainer}>
          <Text style={styles.dateText}>{formatDate(selectedDate)}</Text>
        </View>

        {/* Content Input */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.contentInput}
            placeholder="What's on your mind today?"
            placeholderTextColor="#6b7280"
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            autoFocus={!initialPrompt}
          />
        </View>

        {/* Voice Recording Button */}
        <View style={styles.voiceContainer}>
          <TouchableOpacity
            style={[
              styles.voiceButton,
              isRecording && styles.voiceButtonRecording,
            ]}
            onPress={handleVoicePress}
          >
            <Ionicons
              name={isRecording ? 'stop' : 'mic'}
              size={24}
              color="#ffffff"
            />
          </TouchableOpacity>
          <Text style={styles.voiceText}>
            {isRecording ? 'Tap to stop recording' : 'Tap to record voice'}
          </Text>
        </View>

        {/* Writing Tips */}
        <View style={styles.tipsContainer}>
          <Text style={styles.tipsTitle}>Writing Tips</Text>
          <Text style={styles.tipsText}>
            • Write freely without worrying about grammar or structure{'\n'}
            • Focus on your emotions and experiences{'\n'}
            • Ask yourself: How am I feeling? What happened today?{'\n'}
            • There's no right or wrong way to journal
          </Text>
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
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  saveButton: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#6b7280',
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  dateContainer: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  dateText: {
    color: '#9ca3af',
    fontSize: 16,
    textAlign: 'center',
  },
  inputContainer: {
    flex: 1,
    paddingVertical: 20,
  },
  contentInput: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 24,
    minHeight: 300,
    textAlignVertical: 'top',
  },
  voiceContainer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  voiceButton: {
    backgroundColor: '#8b5cf6',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  voiceButtonRecording: {
    backgroundColor: '#ef4444',
  },
  voiceText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  tipsContainer: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    padding: 20,
    marginVertical: 20,
  },
  tipsTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  tipsText: {
    color: '#d1d5db',
    fontSize: 14,
    lineHeight: 20,
  },
});