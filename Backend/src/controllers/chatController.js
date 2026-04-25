import { query } from '../config/database.js';
import logger from '../utils/logger.js';

// Simple AI response generator (placeholder for actual AI integration)
const generateAIResponse = (message) => {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
    return "Hello! I'm your AI learning assistant. How can I help you today?";
  }
  if (lowerMessage.includes('java')) {
    return "Java is a powerful object-oriented programming language. It's widely used for enterprise applications, Android development, and web backends. Would you like to learn about specific Java concepts like OOP, Collections, or Multithreading?";
  }
  if (lowerMessage.includes('python')) {
    return "Python is a versatile, high-level programming language known for its simplicity. It's popular in data science, AI/ML, web development, and automation. What aspect of Python would you like to explore?";
  }
  if (lowerMessage.includes('dbms') || lowerMessage.includes('database')) {
    return "Database Management Systems (DBMS) are software systems that enable users to create, manage, and manipulate databases. Key concepts include SQL, normalization, indexing, and transactions. What would you like to know more about?";
  }
  if (lowerMessage.includes('math') || lowerMessage.includes('mathematics')) {
    return "Mathematics is fundamental to computer science and many other fields. Topics include calculus, linear algebra, discrete math, and statistics. Which area are you studying?";
  }
  if (lowerMessage.includes('help')) {
    return "I can help you with:\n- Explaining programming concepts\n- Answering subject-related questions\n- Providing study tips\n- Solving practice problems\n\nWhat subject would you like help with?";
  }
  
  return `That's an interesting question about "${message}". Let me help you understand this better. Could you provide more context or specify what aspect you'd like to learn about?`;
};

export const sendMessage = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { message, session_type = 'chat', session_id } = req.body;

    let chatSessionId = session_id;

    // Create new session if not provided
    if (!chatSessionId) {
      const sessionResult = await query(
        'INSERT INTO chat_sessions (user_id, session_type) VALUES ($1, $2) RETURNING id',
        [userId, session_type]
      );
      chatSessionId = sessionResult.rows[0].id;
    }

    // Store user message
    await query(
      'INSERT INTO chat_messages (session_id, role, message) VALUES ($1, $2, $3)',
      [chatSessionId, 'user', message]
    );

    // Generate AI response
    const aiResponse = generateAIResponse(message);

    // Store AI response
    await query(
      'INSERT INTO chat_messages (session_id, role, message) VALUES ($1, $2, $3)',
      [chatSessionId, 'ai', aiResponse]
    );

    res.json({
      success: true,
      data: {
        session_id: chatSessionId,
        message: aiResponse,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getSessions = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const sessionsResult = await query(
      `SELECT cs.*, 
              (SELECT message FROM chat_messages WHERE session_id = cs.id AND role = 'user' ORDER BY timestamp DESC LIMIT 1) as last_message
       FROM chat_sessions cs
       WHERE cs.user_id = $1
       ORDER BY cs.started_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const countResult = await query(
      'SELECT COUNT(*) FROM chat_sessions WHERE user_id = $1',
      [userId]
    );

    res.json({
      success: true,
      data: sessionsResult.rows,
      meta: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count)
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getSession = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    // Verify session belongs to user
    const sessionResult = await query(
      'SELECT * FROM chat_sessions WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Session not found',
        error: 'SESSION_NOT_FOUND'
      });
    }

    // Get messages
    const messagesResult = await query(
      'SELECT * FROM chat_messages WHERE session_id = $1 ORDER BY timestamp ASC',
      [id]
    );

    res.json({
      success: true,
      data: {
        session: sessionResult.rows[0],
        messages: messagesResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteSession = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    // Verify session belongs to user
    const sessionResult = await query(
      'SELECT * FROM chat_sessions WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Session not found',
        error: 'SESSION_NOT_FOUND'
      });
    }

    // Delete messages first (cascade should handle this, but being explicit)
    await query('DELETE FROM chat_messages WHERE session_id = $1', [id]);
    
    // Delete session
    await query('DELETE FROM chat_sessions WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Session deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const processVoice = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { audio_data } = req.body;

    // Placeholder for voice processing
    // In a real implementation, this would:
    // 1. Send audio to speech-to-text service
    // 2. Process the text with AI
    // 3. Convert response to speech
    // 4. Return audio response

    res.json({
      success: true,
      message: 'Voice processing endpoint (placeholder)',
      data: {
        text: "Voice message received",
        response: "This is a placeholder for voice responses."
      }
    });
  } catch (error) {
    next(error);
  }
};

export default {
  sendMessage,
  getSessions,
  getSession,
  deleteSession,
  processVoice
};
