const { GoogleGenAI } = require('@google/genai');

/**
 * Formats a clean, readable fallback text directly from MongoDB metrics
 * when Gemini API key is missing or unavailable.
 */
const formatFallbackInsights = (userQuestion, metrics) => {
  const q = (userQuestion || '').toLowerCase();
  const t = metrics.today || {};
  const y = metrics.yesterday || {};
  const w = metrics.thisWeek || {};
  const m = metrics.thisMonth || {};

  if (q.includes('today') && (q.includes('sale') || q.includes('revenue') || q.includes('order'))) {
    return `**Today's Business Summary:**\n- **Gross Sales:** ₹${t.grossSales.toLocaleString('en-IN')}\n- **Orders Completed:** ${t.ordersCount} (${t.onlineOrdersCount} Online, ${t.offlineOrdersCount} POS Counter)\n- **Returns Amount:** ₹${t.returnAmount.toLocaleString('en-IN')} (${t.returnsCount} returns)\n- **Net Revenue:** ₹${t.netRevenue.toLocaleString('en-IN')}\n- **Average Order Value (AOV):** ₹${t.averageOrderValue.toLocaleString('en-IN')}`;
  }

  if (q.includes('return')) {
    return `**Return Analysis:**\n- **Today's Return Count:** ${t.returnsCount}\n- **Total Return Value:** ₹${t.returnAmount.toLocaleString('en-IN')}\n- **Today's Net Revenue After Returns:** ₹${t.netRevenue.toLocaleString('en-IN')}`;
  }

  if (q.includes('best') || q.includes('top') || q.includes('saree')) {
    const topList = (metrics.topSellingSarees || [])
      .map((item, idx) => `${idx + 1}. **${item.name}** (SKU: ${item.sku}) — ${item.quantitySold} units sold (₹${item.totalRevenue.toLocaleString('en-IN')})`)
      .join('\n');
    return topList ? `**Top-Selling Sarees:**\n${topList}` : "No saree sales data recorded yet.";
  }

  if (q.includes('slow') || q.includes('low')) {
    const slowList = (metrics.slowMovingSarees || [])
      .map((item, idx) => `${idx + 1}. **${item.name}** (SKU: ${item.sku}) — ${item.stockQuantity} in stock (₹${item.sellingPrice.toLocaleString('en-IN')})`)
      .join('\n');
    return slowList ? `**Slow-Moving Inventory (In Stock, Low Sales):**\n${slowList}` : "All active sarees are moving well!";
  }

  if (q.includes('week')) {
    return `**Weekly Sales Performance:**\n- **This Week's Sales:** ₹${w.grossSales.toLocaleString('en-IN')} (${w.ordersCount} orders)\n- **Last Week's Sales:** ₹${w.lastWeekSales.toLocaleString('en-IN')} (${w.lastWeekOrdersCount} orders)\n- **Week-over-Week Growth:** ${w.growthVsLastWeekPct >= 0 ? '+' : ''}${w.growthVsLastWeekPct}%`;
  }

  if (q.includes('month')) {
    return `**Monthly Performance Summary:**\n- **This Month's Sales:** ₹${m.grossSales.toLocaleString('en-IN')} (${m.ordersCount} orders)\n- **Last Month's Sales:** ₹${m.lastMonthSales.toLocaleString('en-IN')} (${m.lastMonthOrdersCount} orders)\n- **Month-over-Month Growth:** ${m.growthVsLastMonthPct >= 0 ? '+' : ''}${m.growthVsLastMonthPct}%`;
  }

  // General executive summary fallback
  return `**Ganesh Sarees Executive Performance Summary:**\n- **Today's Gross Sales:** ₹${t.grossSales.toLocaleString('en-IN')} (${t.ordersCount} orders)\n- **Today's Net Revenue:** ₹${t.netRevenue.toLocaleString('en-IN')} (Returns: ₹${t.returnAmount.toLocaleString('en-IN')})\n- **This Month's Sales:** ₹${m.grossSales.toLocaleString('en-IN')} (${m.ordersCount} orders)\n- **Total Registered Customers:** ${metrics.customers?.totalCustomers || 0}`;
};

/**
 * Generates AI Business Insights using Google Gemini API.
 */
const generateBusinessInsight = async (userQuestion, metrics) => {
  const apiKey = process.env.GEMINI_API_KEY;

  // Fall back to rule-based MongoDB summary if key is absent
  if (!apiKey || apiKey.trim() === '' || apiKey === 'your_gemini_api_key_here') {
    return formatFallbackInsights(userQuestion, metrics);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = `You are the Ganesh Sarees Business AI Assistant.
Answer questions about the business using ONLY the structured data provided to you in the context JSON.
Never invent numbers, sales, orders, returns, customers, or products.
If the required data is unavailable in the context, state clearly that the information is not available.
Be polite, professional, concise, and format financial numbers clearly in Indian Rupees (₹) and percentages.
When mentioning transaction or business dates, always format them as DD-MM-YYYY (e.g., 27-10-2026).`;

    const promptText = `User Question: "${userQuestion}"

Real-Time Business Data Context (from MongoDB Atlas):
${JSON.stringify(metrics, null, 2)}

Provide a clear, helpful, and concise response to the user's question.`;

    // Request Gemini completion using official SDK
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: promptText,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.2
      }
    });

    if (response && response.text) {
      return response.text.trim();
    } else {
      return formatFallbackInsights(userQuestion, metrics);
    }
  } catch (err) {
    console.error('[Gemini API Error]', err.message);
    return formatFallbackInsights(userQuestion, metrics);
  }
};

module.exports = { generateBusinessInsight };
