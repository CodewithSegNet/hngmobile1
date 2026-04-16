import React, { useState, useEffect, useRef } from 'react';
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
  FadeOut,
  Layout,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Palette, Spacing, BorderRadius, Shadows } from '@/constants/theme';

/* ───── storage ───── */
const STORAGE_KEY = '@smart_toolkit_tasks';

/* ───── types ───── */
type Task = {
  id: string;
  title: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  createdAt: number;
  completedAt: number | null;
};

type FilterType = 'all' | 'active' | 'completed';

/* ───── priority config ───── */
const PRIORITIES: { key: Task['priority']; label: string; color: string; icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'] }[] = [
  { key: 'low', label: 'Low', color: Palette.success, icon: 'arrow-down-circle-outline' },
  { key: 'medium', label: 'Medium', color: Palette.warning, icon: 'minus-circle-outline' },
  { key: 'high', label: 'High', color: Palette.error, icon: 'arrow-up-circle-outline' },
];

const getPriorityConfig = (key: Task['priority']) =>
  PRIORITIES.find((p) => p.key === key) ?? PRIORITIES[0];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/* ───────────────────────── Component ───────────────────────── */

export default function TasksScreen() {
  const insets = useSafeAreaInsets();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Task['priority']>('medium');
  const inputRef = useRef<TextInput>(null);

  /* ── persistence ── */
  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) setTasks(JSON.parse(data));
    } catch (e) {
      console.error('Failed to load tasks', e);
    }
  };

  const saveTasks = async (updated: Task[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setTasks(updated);
    } catch (e) {
      console.error('Failed to save tasks', e);
    }
  };

  /* ── actions ── */
  const openNewTask = () => {
    setEditTask(null);
    setTitle('');
    setPriority('medium');
    setModalVisible(true);
  };

  const openEditTask = (task: Task) => {
    setEditTask(task);
    setTitle(task.title);
    setPriority(task.priority);
    setModalVisible(true);
  };

  const handleSave = () => {
    if (!title.trim()) {
      setModalVisible(false);
      return;
    }

    const now = Date.now();
    if (editTask) {
      const updated = tasks.map((t) =>
        t.id === editTask.id
          ? { ...t, title: title.trim(), priority }
          : t
      );
      saveTasks(updated);
    } else {
      const newTask: Task = {
        id: now.toString(),
        title: title.trim(),
        completed: false,
        priority,
        createdAt: now,
        completedAt: null,
      };
      saveTasks([newTask, ...tasks]);
    }
    setModalVisible(false);
  };

  const toggleComplete = (id: string) => {
    const now = Date.now();
    const updated = tasks.map((t) =>
      t.id === id
        ? { ...t, completed: !t.completed, completedAt: !t.completed ? now : null }
        : t
    );
    saveTasks(updated);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Task', 'Are you sure you want to delete this task?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const updated = tasks.filter((t) => t.id !== id);
          saveTasks(updated);
          if (modalVisible) setModalVisible(false);
        },
      },
    ]);
  };

  const clearCompleted = () => {
    const completedCount = tasks.filter((t) => t.completed).length;
    if (completedCount === 0) return;
    Alert.alert(
      'Clear Completed',
      `Remove ${completedCount} completed task${completedCount > 1 ? 's' : ''}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            saveTasks(tasks.filter((t) => !t.completed));
          },
        },
      ]
    );
  };

  /* ── derived data ── */
  const filteredTasks = tasks.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  // Sort: incomplete first (high → medium → low), then completed
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (!a.completed && !b.completed) {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    }
    return (b.completedAt ?? 0) - (a.completedAt ?? 0);
  });

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const activeTasks = totalTasks - completedTasks;
  const progress = totalTasks > 0 ? completedTasks / totalTasks : 0;

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  /* ───── filters config ───── */
  const FILTERS: { key: FilterType; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: totalTasks },
    { key: 'active', label: 'Active', count: activeTasks },
    { key: 'completed', label: 'Done', count: completedTasks },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient colors={Palette.gradientDark} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Tasks</Text>
          <Text style={styles.headerSub}>
            {activeTasks} remaining · {completedTasks} done
          </Text>
        </View>
        <Pressable onPress={openNewTask} style={styles.addBtn}>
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

      {/* Progress Bar */}
      {totalTasks > 0 && (
        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.progressWrap}>
          <View style={styles.progressBar}>
            <LinearGradient
              colors={Palette.gradientPrimary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]}
            />
          </View>
          <Text style={styles.progressText}>
            {Math.round(progress * 100)}% complete
          </Text>
        </Animated.View>
      )}

      {/* Filter Tabs */}
      <Animated.View entering={FadeInDown.delay(150).duration(400)} style={styles.filterRow}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
              {f.label}
            </Text>
            <View style={[styles.filterBadge, filter === f.key && styles.filterBadgeActive]}>
              <Text style={[styles.filterBadgeText, filter === f.key && styles.filterBadgeTextActive]}>
                {f.count}
              </Text>
            </View>
          </Pressable>
        ))}

        {/* Clear completed button */}
        {completedTasks > 0 && (
          <Pressable onPress={clearCompleted} style={styles.clearBtn}>
            <MaterialCommunityIcons name="broom" size={18} color={Palette.textMuted} />
          </Pressable>
        )}
      </Animated.View>

      {/* Task List */}
      <ScrollView
        style={styles.tasksList}
        contentContainerStyle={styles.tasksContent}
        showsVerticalScrollIndicator={false}
      >
        {sortedTasks.length === 0 && (
          <Animated.View entering={FadeIn.duration(400)} style={styles.emptyState}>
            <MaterialCommunityIcons
              name={
                filter === 'completed'
                  ? 'check-circle-outline'
                  : filter === 'active'
                  ? 'clipboard-text-clock-outline'
                  : 'clipboard-check-outline'
              }
              size={64}
              color={Palette.textMuted}
            />
            <Text style={styles.emptyTitle}>
              {filter === 'completed'
                ? 'No completed tasks'
                : filter === 'active'
                ? 'All caught up!'
                : 'No tasks yet'}
            </Text>
            <Text style={styles.emptySub}>
              {filter === 'all'
                ? 'Tap + to create your first task'
                : filter === 'active'
                ? 'Great job! All tasks are done'
                : 'Complete some tasks to see them here'}
            </Text>
          </Animated.View>
        )}

        {sortedTasks.map((task, index) => {
          const pConfig = getPriorityConfig(task.priority);
          return (
            <Animated.View
              key={task.id}
              entering={FadeInDown.delay(index * 50).duration(400)}
              layout={Layout.springify()}
            >
              <Pressable
                onPress={() => toggleComplete(task.id)}
                onLongPress={() => openEditTask(task)}
                style={styles.taskCard}
              >
                <LinearGradient
                  colors={Palette.gradientCard}
                  style={StyleSheet.absoluteFill}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                />

                {/* Priority accent */}
                <View style={[styles.taskAccent, { backgroundColor: pConfig.color }]} />

                {/* Checkbox */}
                <Pressable onPress={() => toggleComplete(task.id)} style={styles.checkboxWrap}>
                  <View
                    style={[
                      styles.checkbox,
                      task.completed && { backgroundColor: Palette.success, borderColor: Palette.success },
                    ]}
                  >
                    {task.completed && (
                      <MaterialCommunityIcons name="check" size={14} color="#fff" />
                    )}
                  </View>
                </Pressable>

                {/* Task Content */}
                <View style={styles.taskContent}>
                  <Text
                    style={[
                      styles.taskTitle,
                      task.completed && styles.taskTitleDone,
                    ]}
                    numberOfLines={2}
                  >
                    {task.title}
                  </Text>
                  <View style={styles.taskMeta}>
                    <View style={[styles.priorityTag, { backgroundColor: `${pConfig.color}15` }]}>
                      <MaterialCommunityIcons name={pConfig.icon} size={12} color={pConfig.color} />
                      <Text style={[styles.priorityText, { color: pConfig.color }]}>
                        {pConfig.label}
                      </Text>
                    </View>
                    <Text style={styles.taskDate}>{formatDate(task.createdAt)}</Text>
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.taskActions}>
                  <Pressable onPress={() => openEditTask(task)} hitSlop={8}>
                    <MaterialCommunityIcons
                      name="pencil-outline"
                      size={18}
                      color={Palette.textMuted}
                    />
                  </Pressable>
                  <Pressable onPress={() => handleDelete(task.id)} hitSlop={8}>
                    <MaterialCommunityIcons
                      name="trash-can-outline"
                      size={18}
                      color={Palette.textMuted}
                    />
                  </Pressable>
                </View>
              </Pressable>
            </Animated.View>
          );
        })}
      </ScrollView>

      {/* ───── Create / Edit Modal ───── */}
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
            <Text style={styles.modalTitle}>
              {editTask ? 'Edit Task' : 'New Task'}
            </Text>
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

          {/* Task Title Input */}
          <View style={styles.modalBody}>
            <Text style={styles.inputLabel}>TASK TITLE</Text>
            <TextInput
              ref={inputRef}
              style={styles.titleInput}
              placeholder="What needs to be done?"
              placeholderTextColor={Palette.textMuted}
              value={title}
              onChangeText={setTitle}
              selectionColor={Palette.primary}
              autoFocus
              multiline
              blurOnSubmit
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />

            {/* Priority Selector */}
            <Text style={[styles.inputLabel, { marginTop: Spacing.lg }]}>PRIORITY</Text>
            <View style={styles.priorityRow}>
              {PRIORITIES.map((p) => (
                <Pressable
                  key={p.key}
                  onPress={() => setPriority(p.key)}
                  style={[
                    styles.priorityOption,
                    priority === p.key && {
                      borderColor: p.color,
                      backgroundColor: `${p.color}15`,
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={p.icon}
                    size={20}
                    color={priority === p.key ? p.color : Palette.textMuted}
                  />
                  <Text
                    style={[
                      styles.priorityOptionText,
                      priority === p.key && { color: p.color },
                    ]}
                  >
                    {p.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Quick tips */}
            <View style={styles.tipsCard}>
              <LinearGradient
                colors={['rgba(124,58,237,0.06)', 'rgba(6,182,212,0.06)']}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
              <MaterialCommunityIcons name="lightbulb-outline" size={18} color={Palette.primaryLight} />
              <Text style={styles.tipsText}>
                Tip: Tap a task to toggle completion. Long-press to edit.
              </Text>
            </View>
          </View>

          {/* Delete button for existing task */}
          {editTask && (
            <Pressable
              onPress={() => handleDelete(editTask.id)}
              style={styles.deleteBtn}
            >
              <MaterialCommunityIcons name="trash-can-outline" size={20} color={Palette.error} />
              <Text style={styles.deleteText}>Delete Task</Text>
            </Pressable>
          )}
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

/* ───── styles ───── */
const styles = StyleSheet.create({
  container: { flex: 1 },

  /* Header */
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

  /* Progress */
  progressWrap: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: 6,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(30, 30, 55, 0.8)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    minWidth: 6,
  },
  progressText: {
    fontSize: 12,
    color: Palette.textMuted,
    fontWeight: '500',
  },

  /* Filters */
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(30, 30, 55, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  filterChipActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primaryLight,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  filterTextActive: {
    color: '#fff',
  },
  filterBadge: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: BorderRadius.full,
    minWidth: 20,
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  filterBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textMuted,
  },
  filterBadgeTextActive: {
    color: '#fff',
  },
  clearBtn: {
    marginLeft: 'auto',
    padding: 8,
    borderRadius: BorderRadius.sm,
    backgroundColor: 'rgba(30, 30, 55, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },

  /* Task List */
  tasksList: { flex: 1 },
  tasksContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 40,
    gap: 10,
  },

  /* Empty State */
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
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },

  /* Task Card */
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Palette.bgCardBorder,
    padding: Spacing.md,
    paddingLeft: Spacing.md + 4,
    ...Shadows.card,
  },
  taskAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    zIndex: 1,
  },

  /* Checkbox */
  checkboxWrap: {
    marginRight: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Palette.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Task content */
  taskContent: {
    flex: 1,
    gap: 6,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Palette.textPrimary,
    lineHeight: 22,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: Palette.textMuted,
  },
  taskMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priorityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '600',
  },
  taskDate: {
    fontSize: 11,
    color: Palette.textMuted,
  },

  /* Task actions */
  taskActions: {
    gap: 12,
    marginLeft: 8,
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
  modalCloseText: {
    fontSize: 15,
    color: Palette.textSecondary,
    fontWeight: '500',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  modalSaveBtn: {
    borderRadius: BorderRadius.sm,
    overflow: 'hidden',
  },
  modalSaveGradient: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
  },
  modalSaveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  modalBody: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textMuted,
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  titleInput: {
    backgroundColor: 'rgba(30, 30, 55, 0.6)',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    fontWeight: '600',
    color: Palette.textPrimary,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    minHeight: 56,
  },

  /* Priority selector */
  priorityRow: {
    flexDirection: 'row',
    gap: 10,
  },
  priorityOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    backgroundColor: 'rgba(30, 30, 55, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  priorityOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textMuted,
  },

  /* Tips */
  tipsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: Spacing.xl,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.1)',
  },
  tipsText: {
    flex: 1,
    fontSize: 13,
    color: Palette.textSecondary,
    fontWeight: '500',
    lineHeight: 18,
  },

  /* Delete button */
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
