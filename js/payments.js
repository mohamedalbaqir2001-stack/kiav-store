// Kiav Shop - Payment Processing Module
// يدعم بطاقات الدفع الإلكتروني (Stripe) والتحويل اليدوي للمحفظة

const SUPABASE_URL = window.KIAV_CONFIG?.supabaseUrl || '';
const WALLET_NUMBER = '07817405606';

async function initiatePayment(orderData) {
  const { method, amount, orderNumber, customer } = orderData;

  if (method === 'تحويل محفظة') {
    alert(`يرجى تحويل المبلغ المطلوبة إلى محفظة (زين كاش / آسيا حوالة) على الرقم:\n${WALLET_NUMBER}\n\nسيتم تأكيد طلبك بمجرد وصول التحويل`);
    return { success: true };
  }

  if (method === 'بطاقة دفع إلكتروني') {
    return await initiateMastercard(orderData);
  }

  return { success: true, message: 'الدفع عند الاستلام' };
}

async function initiateMastercard({ amount, orderNumber, customer }) {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/stripe-checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${window.KIAV_CONFIG.supabaseAnonKey}`
      },
      body: JSON.stringify({ amount, orderNumber, customer })
    });

    const result = await response.json();

    if (result.url) {
      window.location.href = result.url;
      return { success: true, sessionId: result.sessionId };
    }

    return { success: false, message: result.error || 'فشل بدء الدفع بالبطاقة' };
  } catch (e) {
    console.error('Mastercard error:', e);
    return { success: false, message: 'تعذر الاتصال ببوابة الدفع' };
  }
}

window.KiavPayments = {
  initiatePayment,
  initiateMastercard
};
