// app/workspace/study-plan/pending/page.jsx
'use client';
import React, { useState, useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import { ListChecks, ArrowLeft, Calendar, BookOpen, Clock } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function PendingTasksPage() {
  const { user } = useUser();
  const router = useRouter();
  const [pendingTasks, setPendingTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      loadPendingTasks();
    }
  }, [user?.id]);

  const loadPendingTasks = async () => {
    try {
      const response = await fetch(`/api/study-plan?userId=${user.id}`);
      const data = await response.json();

      if (data.studyPlan) {
        const allPendingTasks = data.studyPlan.weeklySchedule.flatMap(day => 
          day.tasks.map(task => ({
            ...task,
            day: day.day,
            date: day.date,
            isToday: day.isToday
          }))
        );
        setPendingTasks(allPendingTasks);
      }
    } catch (error) {
      console.error('Error loading pending tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#161B22] text-white min-h-screen p-4 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-green-400">Loading pending tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#161B22] text-white min-h-screen p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => router.push('/workspace/study-plan')}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <ListChecks size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Pending Tasks</h1>
              <p className="text-gray-400">Tasks waiting to be completed</p>
            </div>
          </div>
        </div>

        {/* Tasks List */}
        <div className="space-y-4">
          {pendingTasks.length > 0 ? (
            pendingTasks.map((task) => (
              <div key={task.id} className="bg-[#1f2937] border border-blue-500/30 rounded-lg p-4 hover:border-blue-500/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <BookOpen size={20} className="text-blue-400 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <h3 className="text-white font-medium text-lg mb-2">{task.text}</h3>
                      <div className="flex items-center gap-4 text-sm text-gray-400">
                        <div className="flex items-center gap-1">
                          <Calendar size={14} />
                          <span>{task.day} {task.date}</span>
                          {task.isToday && (
                            <span className="bg-green-600 text-white px-2 py-1 rounded text-xs ml-2">Today</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock size={14} />
                          <span>{task.estimatedTime || 10} minutes</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                    Pending
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <ListChecks size={64} className="mx-auto text-gray-500 mb-4" />
              <h3 className="text-xl font-semibold text-gray-400 mb-2">No Pending Tasks</h3>
              <p className="text-gray-500">All tasks are completed! Great job! 🎉</p>
              <button
                onClick={() => router.push('/workspace/study-plan')}
                className="mt-4 bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-colors"
              >
                Back to Study Plan
              </button>
            </div>
          )}
        </div>

        {/* Stats */}
        {pendingTasks.length > 0 && (
          <div className="mt-8 p-4 bg-blue-900/20 border border-blue-700/30 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-300 text-sm">Total Pending Tasks</p>
                <p className="text-2xl font-bold text-white">{pendingTasks.length}</p>
              </div>
              <button
                onClick={() => router.push('/workspace/study-plan')}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Back to Study Plan
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}