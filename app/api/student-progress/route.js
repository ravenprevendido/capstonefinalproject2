import { db } from '@/config/db';
import { studentProgressTable, enrollmentsTable, lessonsTable } from '@/config/schema';
import { eq, and } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getAuth } from '@clerk/nextjs/server';

export async function POST(request) {
  try {
    const { userId } = getAuth(request);
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { course_id, lesson_id, quiz_id, assignment_id, completed, score, answers } = await request.json();

    console.log("📝 Student progress update:", {
      userId,
      course_id,
      lesson_id,
      quiz_id,
      assignment_id,
      completed,
      score
    });

    // Validate required fields
    if (!course_id) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });
    }

    // Check if progress record already exists
    const existingProgress = await db
      .select()
      .from(studentProgressTable)
      .where(
        and(
          eq(studentProgressTable.student_id, userId),
          eq(studentProgressTable.course_id, parseInt(course_id)),
          lesson_id ? eq(studentProgressTable.lesson_id, parseInt(lesson_id)) : 
          quiz_id ? eq(studentProgressTable.quiz_id, parseInt(quiz_id)) :
          assignment_id ? eq(studentProgressTable.assignment_id, parseInt(assignment_id)) :
          eq(studentProgressTable.lesson_id, 0) // Fallback
        )
      )
      .then(rows => rows[0]);

    let result;

    if (existingProgress) {
      // Update existing progress
      result = await db
        .update(studentProgressTable)
        .set({
          completed: completed !== undefined ? completed : existingProgress.completed,
          score: score !== undefined ? score : existingProgress.score,
          submitted_at: new Date()
        })
        .where(eq(studentProgressTable.id, existingProgress.id))
        .returning();
    } else {
      // Create new progress record
      result = await db
        .insert(studentProgressTable)
        .values({
          student_id: userId,
          course_id: parseInt(course_id),
          lesson_id: lesson_id ? parseInt(lesson_id) : null,
          quiz_id: quiz_id ? parseInt(quiz_id) : null,
          assignment_id: assignment_id ? parseInt(assignment_id) : null,
          completed: completed || true,
          score: score || null,
          submitted_at: new Date()
        })
        .returning();
    }

    console.log("✅ Progress updated successfully:", result[0]);

    // Update enrollment progress for any completion (lesson, quiz, or assignment)
    if (completed && !existingProgress?.completed) {
      await updateEnrollmentProgress(userId, parseInt(course_id));
    }

    return NextResponse.json(result[0]);

  } catch (error) {
    console.error('❌ Error updating student progress:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function updateEnrollmentProgress(studentId, courseId) {
  try {
    // Calculate overall progress including lessons, quizzes, and assignments
    const progressRecords = await db
      .select()
      .from(studentProgressTable)
      .where(
        and(
          eq(studentProgressTable.student_id, studentId),
          eq(studentProgressTable.course_id, courseId),
          eq(studentProgressTable.completed, true)
        )
      );

    // Get total counts of all items
    const [totalLessons, totalQuizzes, totalAssignments] = await Promise.all([
      db
        .select()
        .from(lessonsTable)
        .where(eq(lessonsTable.course_id, courseId))
        .then(rows => rows.length),
      
      db
        .select()
        .from(quizzesTable)
        .where(eq(quizzesTable.course_id, courseId))
        .then(rows => rows.length),
      
      db
        .select()
        .from(assignmentsTable)
        .where(eq(assignmentsTable.course_id, courseId))
        .then(rows => rows.length)
    ]);

    const totalItems = totalLessons + totalQuizzes + totalAssignments;
    const completedItems = progressRecords.length;

    const progress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    // Update enrollment progress
    await db
      .update(enrollmentsTable)
      .set({
        progress,
        last_accessed: new Date()
      })
      .where(
        and(
          eq(enrollmentsTable.student_id, studentId),
          eq(enrollmentsTable.course_id, courseId)
        )
      );

    console.log(`📊 Updated progress for student ${studentId}: ${progress}% (${completedItems}/${totalItems} items)`);

  } catch (error) {
    console.error('Error updating enrollment progress:', error);
  }
}

// REMOVED THE DUPLICATE POST FUNCTION - Only one POST function should exist