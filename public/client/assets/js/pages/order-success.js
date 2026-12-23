// Đơn chưa thanh toán (đang trả ở tab ZaloPay/VNPay): hỏi lại trang này mỗi 3 giây,
// server đánh dấu đã thanh toán qua callback thì tải lại để hiện trạng thái mới
if (document.querySelector("[order-unpaid]")) {
  const timer = setInterval(async () => {
    const html = await fetch(location.href).then(res => res.text()).catch(() => "");
    if (html && !html.includes("order-unpaid")) {
      clearInterval(timer);
      location.reload();
    }
  }, 3000);
}
