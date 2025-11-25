// app/api/student/quizzes/route.js
import { db } from '@/config/db';
import { quizzesTable, studentProgressTable, coursesTable, enrollmentsTable } from '@/config/schema';
import { eq, and } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getAuth } from '@clerk/nextjs/server';

export async function GET(request) {
  try {
    const { userId } = getAuth(request);
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get student's enrolled courses
    const enrollments = await db
      .select()
      .from(enrollmentsTable)
      .where(eq(enrollmentsTable.student_id, userId));

    if (enrollments.length === 0) {
      return NextResponse.json([]);
    }

    const courseIds = enrollments.map(enrollment => enrollment.course_id);

    // Get all quizzes for enrolled courses
    const allQuizzes = await db
      .select({
        id: quizzesTable.id,
        title: quizzesTable.title,
        description: quizzesTable.description,
        course_id: quizzesTable.course_id,
        course_title: coursesTable.title,
        deadline: quizzesTable.deadline,
        questions: quizzesTable.questions,
      })
      .from(quizzesTable)
      .innerJoin(coursesTable, eq(quizzesTable.course_id, coursesTable.id))
      .where(eq(coursesTable.id, courseIds[0])) // For now, get first course
      .orderBy(quizzesTable.created_at);

    // Get student's progress for these quizzes
    const progressRecords = await db
      .select()
      .from(studentProgressTable)
      .where(
        and(
          eq(studentProgressTable.student_id, userId),
          eq(studentProgressTable.course_id, courseIds[0])
        )
      );

    // Combine quiz data with progress
    const quizzesWithProgress = allQuizzes.map(quiz => {
      const progress = progressRecords.find(record => record.quiz_id === quiz.id);
      const now = new Date();
      const dueDate = new Date(quiz.deadline);
      
      let status = 'Pending';
      if (progress?.completed) {
        status = 'Completed';
      } else if (dueDate < now) {
        status = 'Overdue';
      }

      return {
        id: quiz.id,
        title: quiz.title,
        course: quiz.course_title,
        courseId: quiz.course_id,
        due: dueDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
        status,
        score: progress?.score ? `${progress.score}%` : null,
        completed: progress?.completed || false,
      };
    });

    return NextResponse.json(quizzesWithProgress);

  } catch (error) {
    console.error('Error fetching student quizzes:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}