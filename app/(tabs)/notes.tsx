import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInRight,
  FadeOut,
  Layout,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Palette, Spacing, BorderRadius, Shadows } from '@/constants/theme';

const STORAGE_KEY = '@smart_toolkit_notes';

type Note = {
  id: string;
  title: string;
  body: string;
  color: string;
  createdAt: number;
  updatedAt: number;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function NotesScreen() {
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editNote, setEditNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedColor, setSelectedColor] = useState<string>(Palette.noteColors[0]);

  // Load notes on mount
  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) setNotes(JSON.parse(data));
    } catch (e) {
      console.error('Failed to load notes', e);
    }
  };

  const saveNotes = async (updated: Note[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setNotes(updated);
    } catch (e) {
      console.error('Failed to save notes', e);
    }
  };

  const openNewNote = () => {
    setEditNote(null);
    setTitle('');
    setBody('');
    setSelectedColor(Palette.noteColors[Math.floor(Math.random() * Palette.noteColors.length)]);
    setModalVisible(true);
  };

  const openEditNote = (note: Note) => {
    setEditNote(note);
    setTitle(note.title);
    setBody(note.body);
    setSelectedColor(note.color);
    setModalVisible(true);
  };

  const handleSave = () => {
    if (!title.trim() && !body.trim()) {
      setModalVisible(false);
      return;
    }

    const now = Date.now();
    if (editNote) {
      const updated = notes.map((n) =>
        n.id === editNote.id
          ? { ...n, title: title.trim(), body: body.trim(), color: selectedColor, updatedAt: now }
          : n
      );
      saveNotes(updated);
    } else {
      const newNote: Note = {
        id: now.toString(),
        title: title.trim(),
        body: body.trim(),
        color: selectedColor,
        createdAt: now,
        updatedAt: now,
      };
      saveNotes([newNote, ...notes]);
    }
    setModalVisible(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Note', 'Are you sure you want to delete this note?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const updated = notes.filter((n) => n.id !== id);
          saveNotes(updated);
          if (modalVisible) setModalVisible(false);
        },
      },
    ]);
  };

  const filteredNotes = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.body.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient colors={Palette.gradientDark} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Quick Notes</Text>
          <Text style={styles.headerSub}>{notes.length} note{notes.length !== 1 ? 's' : ''}</Text>
        </View>
        <Pressable onPress={openNewNote} style={styles.addBtn}>
          <LinearGradient
            colors={Palette.gradientPrimary}
            style={styles.addGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <MaterialCommunityIcons name="plus" size={24} color="#fff" />
          </LinearGradient>
        </Pressable>
      </Animated.View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={20} color={Palette.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search notes..."
          placeholderTextColor={Palette.textMuted}
          value={search}
          onChangeText={setSearch}
          selectionColor={Palette.primary}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')}>
            <MaterialCommunityIcons name="close-circle" size={18} color={Palette.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Notes List */}
      <ScrollView
        style={styles.notesList}
        contentContainerStyle={styles.notesContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredNotes.length === 0 && (
          <Animated.View entering={FadeIn.duration(400)} style={styles.emptyState}>
            <MaterialCommunityIcons name="note-off-outline" size={64} color={Palette.textMuted} />
            <Text style={styles.emptyTitle}>
              {search ? 'No matching notes' : 'No notes yet'}
            </Text>
            <Text style={styles.emptySub}>
              {search ? 'Try a different search term' : 'Tap + to create your first note'}
            </Text>
          </Animated.View>
        )}

        {filteredNotes.map((note, index) => (
          <Animated.View
            key={note.id}
            entering={FadeInDown.delay(index * 60).duration(400)}
            layout={Layout.springify()}
          >
            <Pressable
              onPress={() => openEditNote(note)}
              onLongPress={() => handleDelete(note.id)}
              style={styles.noteCard}
            >
              <View style={[styles.noteAccent, { backgroundColor: note.color }]} />
              <LinearGradient
                colors={Palette.gradientCard}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
              <View style={styles.noteContent}>
                {note.title ? (
                  <Text style={styles.noteTitle} numberOfLines={1}>
                    {note.title}
                  </Text>
                ) : null}
                {note.body ? (
                  <Text style={styles.noteBody} numberOfLines={3}>
                    {note.body}
                  </Text>
                ) : null}
                <Text style={styles.noteDate}>{formatDate(note.updatedAt)}</Text>
              </View>
            </Pressable>
          </Animated.View>
        ))}
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView
          style={styles.modalContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <LinearGradient colors={Palette.gradientDark} style={StyleSheet.absoluteFill} />

          {/* Modal Header */}
          <View style={[styles.modalHeader, { paddingTop: insets.top + 8 }]}>
            <Pressable onPress={() => setModalVisible(false)} style={styles.modalCloseBtn}>
              <Text style={styles.modalCloseText}>Cancel</Text>
            </Pressable>
            <Text style={styles.modalTitle}>{editNote ? 'Edit Note' : 'New Note'}</Text>
            <Pressable onPress={handleSave} style={styles.modalSaveBtn}>
              <LinearGradient
                colors={Palette.gradientPrimary}
                style={styles.modalSaveGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.modalSaveText}>Save</Text>
              </LinearGradient>
            </Pressable>
          </View>

          {/* Color Picker */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorRow}>
            {Palette.noteColors.map((color) => (
              <Pressable
                key={color}
                onPress={() => setSelectedColor(color)}
                style={[
                  styles.colorDot,
                  { backgroundColor: color },
                  selectedColor === color && styles.colorDotActive,
                ]}
              >
                {selectedColor === color && (
                  <MaterialCommunityIcons name="check" size={16} color="#fff" />
                )}
              </Pressable>
            ))}
          </ScrollView>

          {/* Inputs */}
          <ScrollView style={styles.modalBody} keyboardDismissMode="on-drag">
            <TextInput
              style={styles.titleInput}
              placeholder="Title"
              placeholderTextColor={Palette.textMuted}
              value={title}
              onChangeText={setTitle}
              selectionColor={Palette.primary}
              autoFocus
            />
            <TextInput
              style={styles.bodyInput}
              placeholder="Start writing..."
              placeholderTextColor={Palette.textMuted}
              value={body}
              onChangeText={setBody}
              selectionColor={Palette.primary}
              multiline
              textAlignVertical="top"
            />
          </ScrollView>

          {/* Delete button for existing note */}
          {editNote && (
            <Pressable
              onPress={() => handleDelete(editNote.id)}
              style={styles.deleteBtn}
            >
              <MaterialCommunityIcons name="trash-can-outline" size={20} color={Palette.error} />
              <Text style={styles.deleteText}>Delete Note</Text>
            </Pressable>
          )}
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: Palette.textPrimary,
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 14,
    color: Palette.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    borderRadius: 22,
    ...Shadows.glow,
  },
  addGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    backgroundColor: 'rgba(30,30,55,0.6)',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    marginBottom: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Palette.textPrimary,
    padding: 0,
  },
  notesList: { flex: 1 },
  notesContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 40,
    gap: 12,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.textSecondary,
  },
  emptySub: {
    fontSize: 14,
    color: Palette.textMuted,
  },
  noteCard: {
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Palette.bgCardBorder,
    ...Shadows.card,
  },
  noteAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    zIndex: 1,
  },
  noteContent: {
    padding: Spacing.md,
    paddingLeft: Spacing.md + 4,
    gap: 6,
  },
  noteTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  noteBody: {
    fontSize: 14,
    color: Palette.textSecondary,
    lineHeight: 20,
  },
  noteDate: {
    fontSize: 11,
    color: Palette.textMuted,
    marginTop: 2,
  },

  /* ─── Modal ─── */
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  modalCloseBtn: { padding: 4 },
  modalCloseText: { fontSize: 15, color: Palette.textSecondary, fontWeight: '500' },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  modalSaveBtn: { borderRadius: BorderRadius.sm, overflow: 'hidden' },
  modalSaveGradient: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
  },
  modalSaveText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  colorRow: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: 10,
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotActive: {
    borderWidth: 2,
    borderColor: '#fff',
    ...Shadows.glow,
  },
  modalBody: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  titleInput: {
    fontSize: 22,
    fontWeight: '700',
    color: Palette.textPrimary,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  bodyInput: {
    fontSize: 16,
    color: Palette.textPrimary,
    lineHeight: 24,
    paddingTop: 16,
    minHeight: 200,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.md,
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.2)',
  },
  deleteText: {
    fontSize: 15,
    fontWeight: '600',
    color: Palette.error,
  },
});
