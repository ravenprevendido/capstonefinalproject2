// student/components/AITutorPage.jsx (Updated)
"use client";
import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { FaRobot, FaUser } from "react-icons/fa";

export default function AITutorPage() {
  const { user, isLoaded } = useUser();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isLoaded) {
      const name = user?.firstName || user?.username;
      setMessages([
        {
          role: "assistant",
          content: `Hello, ${name}! I'm your AI Tutor. You can ask me anything about your courses. What would you like to know?`,
        },
      ]);
    }
  }, [isLoaded, user]);

  const trackStudentQuestion = async (question, aiResponse, subject = 'General') => {
    try {
      const response = await fetch('/api/student-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          ai_response: aiResponse,
          subject,
          course_id: getCourseFromQuestion(question)
        })
      });

      if (!response.ok) {
        console.error('Failed to track question');
      }
    } catch (error) {
      console.error('Error tracking question:', error);
    }
  };

  const getCourseFromQuestion = (question) => {
    // Simple keyword matching - you can enhance this based on your courses
    const lowerQuestion = question.toLowerCase();
    if (lowerQuestion.includes('python')) return 1;
    if (lowerQuestion.includes('java')) return 2;
    if (lowerQuestion.includes('html') || lowerQuestion.includes('css') || lowerQuestion.includes('web')) return 3;
    if (lowerQuestion.includes('data structure') || lowerQuestion.includes('algorithm')) return 4;
    return null;
  };

  const getSubjectFromQuestion = (question) => {
    const lowerQuestion = question.toLowerCase();
    if (lowerQuestion.includes('python')) return 'Python';
    if (lowerQuestion.includes('java')) return 'Java';
    if (lowerQuestion.includes('html') || lowerQuestion.includes('css') || lowerQuestion.includes('web')) return 'Web Development';
    if (lowerQuestion.includes('data structure') || lowerQuestion.includes('algorithm')) return 'Data Structures';
    if (lowerQuestion.includes('machine learning') || lowerQuestion.includes('ml')) return 'Machine Learning';
    if (lowerQuestion.includes('database') || lowerQuestion.includes('sql')) return 'Database';
    return 'General';
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: input,
          mode: "chatbot",
        }),
      });

      const data = await res.json();

      if (data.text) {
        const aiResponse = data.text;
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: aiResponse },
        ]);
        
        // Track the question and AI response
        await trackStudentQuestion(input, aiResponse, getSubjectFromQuestion(input));
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "Sorry, I couldn't generate an answer.",
          },
        ]);
      }
    } catch (error) {
      console.error("Error:", error);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Error connecting to AI service." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-82 md:w-full md:ml-0 -ml-6 flex flex-col items-center justify-center bg-[#0D1117] px-3 sm:px-6 py-6">
      <div className="w-full max-w-3xl bg-[#161B22] rounded-2xl shadow-2xl flex flex-col h-[85vh] sm:h-[80vh]">

        <h1 className="text-[15px] sm:text-[20px] md:text-[25px] font-semibold text-center text-white mb-5 sm:mb-5 px-2">
          Your Personal AI Assistance For Learning
        </h1>

        <div className="flex-1 overflow-y-auto space-y-5 px-2 sm:px-4 bg-[#0F1622] rounded-xl p-3 sm:p-5 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex items-end gap-2 sm:gap-3 ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {msg.role === "assistant" && (
                <FaRobot className="text-green-400 text-lg sm:text-xl shrink-0" />
              )}

              <div
                className={`px-3 sm:px-4 py-2 sm:py-3 rounded-2xl text-xs sm:text-sm leading-relaxed max-w-[85%] sm:max-w-[80%] wrap-break-word ${
                  msg.role === "assistant"
                    ? "bg-[#21262D] text-gray-100 text-left"
                    : "bg-[#238636] text-white text-right"
                }`}
              >
                {msg.content}
              </div>

              {msg.role === "user" && user?.imageUrl && (
                <img
                  src={user.imageUrl}
                  alt="User Avatar"
                  className="w-8 h-8 rounded-full border border-blue-400 object-cover"
                />
              )}
            </div>
          ))}

          {loading && (
            <div className="flex justify-start items-center gap-2 text-gray-400 text-xs sm:text-sm animate-pulse">
              <FaRobot className="text-green-400" />
              <p>AI Tutor is thinking...</p>
            </div>
          )}
        </div>

        <form
          onSubmit={sendMessage}
          className="mt-4 sm:mt-5 flex items-center gap-2 sm:gap-3 bg-[#0F1622] rounded-xl p-2 sm:p-3 border border-[#30363D]"
        >
          <input
            type="text"
            placeholder="Ask your question here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 bg-transparent text-white placeholder-gray-400 outline-none px-2 text-xs sm:text-sm"
          />

          <button
            type="submit"
            disabled={loading}
            className="bg-[#238636] hover:bg-[#2EA043] px-3 sm:px-4 py-2 rounded-lg transition-all duration-200 text-white font-semibold text-sm"
          >
            ➤
          </button>
        </form>
      </div>
    </div>
  );
}