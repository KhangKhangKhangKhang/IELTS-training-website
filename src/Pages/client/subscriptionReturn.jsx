import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSubscription } from "../../context/SubscriptionContext";
import { getPaymentStatusAPI } from "../../services/apiSubscription";

const PAYMENT_MESSAGES = {
  LOADING: ["⏳", "Đang kiểm tra thanh toán", "Hệ thống đang kiểm tra giao dịch của bạn."],
  PENDING: ["⏳", "Đang chờ xác nhận", "Giao dịch đang chờ xác nhận. Bạn có thể tải lại trang để kiểm tra sau."],
  SUCCESS: ["✅", "Thanh toán thành công!", "Giao dịch của bạn đã được xác nhận."],
  FAILED: ["❌", "Thanh toán thất bại", "Bạn có thể thử lại hoặc liên hệ hỗ trợ."],
  EXPIRED: ["❌", "Giao dịch đã hết hạn", "Vui lòng tạo giao dịch mới nếu bạn vẫn muốn thanh toán."],
  REFUNDED: ["↩️", "Giao dịch đã được hoàn tiền", "Liên hệ hỗ trợ nếu cần kiểm tra khoản hoàn tiền."],
  UNKNOWN: ["❔", "Chưa xác minh được giao dịch", "Vui lòng tải lại trang hoặc kiểm tra trong mục Gói."],
};

const SubscriptionReturn = () => {
  const [params] = useSearchParams();
  const txnRef = params.get("txnRef");
  const { refresh } = useSubscription();
  const [payment, setPayment] = useState(null);

  useEffect(() => {
    if (!txnRef) return;

    let canceled = false;
    let timer;
    let remainingChecks = 20;
    const checkStatus = async () => {
      try {
        const { status } = await getPaymentStatusAPI(txnRef);
        if (canceled) return;
        setPayment({ txnRef, status });
        if (status === "PENDING" && --remainingChecks > 0) {
          timer = setTimeout(checkStatus, 3000);
        }
      } catch {
        if (!canceled) setPayment({ txnRef, status: "UNKNOWN" });
      }
    };

    checkStatus();
    return () => {
      canceled = true;
      clearTimeout(timer);
    };
  }, [txnRef]);

  const status = txnRef ? (payment?.txnRef === txnRef ? payment.status : "LOADING") : "UNKNOWN";
  const [icon, title, message] = PAYMENT_MESSAGES[status] ?? PAYMENT_MESSAGES.UNKNOWN;

  useEffect(() => {
    if (status === "SUCCESS") refresh();
  }, [status, refresh]);

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-gradient-to-br from-[#eef2ff] via-white to-[#fff1f2]">
      <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_5px_0_#e6e6ed] p-8 max-w-md w-full text-center">
        <div className="text-6xl mb-4" aria-hidden="true">{icon}</div>
        <div role="status">
          <h1 className="text-2xl font-black text-[#1e1b4b] mb-2">{title}</h1>
          <p className="text-[#64748b] mb-6">{message}</p>
        </div>
        <Link
          to="/subscription"
          className="inline-block px-5 py-2.5 rounded-2xl bg-gradient-to-br from-[#fb7185] to-[#f59e0b] text-white font-extrabold text-sm shadow-[0_4px_0_#b45309]"
        >
          Về trang gói
        </Link>
      </div>
    </div>
  );
};

export default SubscriptionReturn;
