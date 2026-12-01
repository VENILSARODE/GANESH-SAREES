const { getBusinessMetrics } = require('../services/aiAnalyticsService');
const { generateBusinessInsight } = require('../services/geminiService');

/**
 * @desc    Process AI Chat message for Admin & Store Admin
 * @route   POST /api/ai-assistant/chat
 * @access  Private (Admin, Store Admin, Cashier)
 */
const handleAIChat = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid question for the AI Assistant.'
      });
    }

    const sanitizedQuestion = message.trim().slice(0, 500);

    // 1. Fetch real-time aggregated metrics from MongoDB Atlas
    const businessMetrics = await getBusinessMetrics();

    // 2. Generate grounded response via Gemini API (or structured fallback)
    const aiAnswer = await generateBusinessInsight(sanitizedQuestion, businessMetrics);

    return res.json({
      success: true,
      question: sanitizedQuestion,
      answer: aiAnswer,
      asOf: businessMetrics.asOf
    });
  } catch (error) {
    console.error('[AI Assistant Controller Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process AI Assistant request. Please try again.'
    });
  }
};

module.exports = { handleAIChat };
