import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const formatINR = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatPaymentLabel = (method) => {
  if (method === "COD") return "Cash on Delivery (COD)";
  if (method === "ONLINE") return "Online Payment";
  if (method === "EMI") return "Monthly EMI Plan";
  return method || "Pending";
};

function renderOrderPdf(order, { isAdminCopy = false } = {}) {
  if (!order) return;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;

  // 1. Dark Slate Brand Header Banner
  doc.setFillColor(9, 13, 22);
  doc.rect(0, 0, pageWidth, 86, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("shopsphere.", margin, 42);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(56, 189, 248);
  doc.text(
    isAdminCopy
      ? "OFFICIAL TAX INVOICE & CUSTOMER BILL (ADMIN COPY)"
      : "OFFICIAL ORDER INVOICE & RECEIPT",
    margin,
    60,
  );

  doc.setTextColor(226, 232, 240);
  doc.setFontSize(10);
  doc.text(
    `${isAdminCopy ? "Bill" : "Order"} #${String(order._id || "")
      .slice(-8)
      .toUpperCase()}`,
    pageWidth - margin,
    42,
    { align: "right" },
  );
  doc.setFontSize(9);
  doc.text(
    order.createdAt
      ? new Date(order.createdAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "",
    pageWidth - margin,
    58,
    { align: "right" },
  );

  // 2. Order Metadata & Customer Shipping Box
  let yPos = 114;
  const boxHeight = isAdminCopy ? 132 : 114;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, yPos, contentWidth, boxHeight, 6, 6, "FD");

  // Subtle vertical divider between columns
  const midX = pageWidth / 2;
  doc.line(midX, yPos + 12, midX, yPos + boxHeight - 12);

  // Left Column: Order & Payment Info
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(37, 99, 235);
  doc.text("ORDER & PAYMENT DETAILS", margin + 14, yPos + 20);

  const isPaid = order.isPaid || order.paymentStatus === "paid";
  const paymentMethodText = `${formatPaymentLabel(order.paymentMethod)}${
    order.paymentChannel ? ` (${order.paymentChannel})` : ""
  }`;
  const paymentStatusText = isPaid
    ? "Paid"
    : order.paymentMethod === "COD"
      ? "Payable on Delivery"
      : "Pending";

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.2);
  doc.setTextColor(15, 23, 42);
  doc.text(`Order ID: ${order._id || "N/A"}`, margin + 14, yPos + 38);
  doc.text(`Order Status: ${order.status || "Placed"}`, margin + 14, yPos + 54);
  doc.text(`Payment Method: ${paymentMethodText}`, margin + 14, yPos + 70);
  doc.text(`Payment Status: ${paymentStatusText}`, margin + 14, yPos + 86);

  if (order.paymentId) {
    doc.setFontSize(8.8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Transaction ID: ${order.paymentId}`, margin + 14, yPos + 102);
  }

  // Right Column: Customer & Shipping Address
  const rightColX = midX + 14;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(37, 99, 235);
  doc.text(
    isAdminCopy ? "CUSTOMER & DELIVERY ADDRESS" : "DELIVERY ADDRESS",
    rightColX,
    yPos + 20,
  );

  const addr = order.shippingAddress || {};
  const customerName = addr.fullName || order.user?.name || "Customer";
  const customerEmail = order.user?.email || "";

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `${customerName}${addr.addressType ? ` (${addr.addressType})` : ""}`,
    rightColX,
    yPos + 38,
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.2);
  doc.setTextColor(51, 65, 85);

  let rightCursorY = yPos + 54;

  if (isAdminCopy && customerEmail) {
    doc.text(`Email: ${customerEmail}`, rightColX, rightCursorY);
    rightCursorY += 14;
  }

  const streetLines = doc.splitTextToSize(
    addr.address || "Address on file",
    contentWidth / 2 - 26,
  );
  doc.text(streetLines, rightColX, rightCursorY);
  rightCursorY += streetLines.length * 13;

  const cityPinLine = [addr.city, addr.postalCode].filter(Boolean).join(" - ");
  if (cityPinLine) {
    doc.text(cityPinLine, rightColX, rightCursorY);
    rightCursorY += 14;
  }

  if (addr.phone) {
    doc.text(`Phone: +91 ${addr.phone}`, rightColX, rightCursorY);
  }

  // 3. Itemized Products Table
  yPos += boxHeight + 18;

  const tableRows = (order.items || []).map((item, index) => {
    const qty = Number(item.quantity) || 1;
    const unitPrice = Number(item.price) || 0;
    return [
      index + 1,
      `${item.name}${item.size ? ` (${item.size})` : ""}`,
      qty,
      formatINR(unitPrice),
      formatINR(unitPrice * qty),
    ];
  });

  autoTable(doc, {
    startY: yPos,
    margin: { left: margin, right: margin },
    head: [["#", "Product Description", "Qty", "Unit Price", "Amount"]],
    body: tableRows,
    theme: "grid",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9.5,
    },
    bodyStyles: {
      textColor: [15, 23, 42],
      fontSize: 9.5,
      cellPadding: 8,
    },
    columnStyles: {
      0: { cellWidth: 32, halign: "center" },
      1: { cellWidth: "auto" },
      2: { cellWidth: 42, halign: "center" },
      3: { cellWidth: 92, halign: "right" },
      4: { cellWidth: 96, halign: "right", fontStyle: "bold" },
    },
  });

  // 4. Totals Summary Box
  const finalY = doc.lastAutoTable.finalY + 18;
  const summaryWidth = 220;
  const summaryX = pageWidth - margin - summaryWidth;

  const computedSubtotal =
    order.subtotal !== undefined
      ? Number(order.subtotal)
      : (order.items || []).reduce(
          (sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 1),
          0,
        );
  const shippingCharge = Number(order.shipping || 0);
  const grandTotal =
    order.total !== undefined
      ? Number(order.total)
      : computedSubtotal + shippingCharge;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(summaryX, finalY, summaryWidth, 86, 6, 6, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text("Items Subtotal:", summaryX + 12, finalY + 22);
  doc.text(
    formatINR(computedSubtotal),
    summaryX + summaryWidth - 12,
    finalY + 22,
    { align: "right" },
  );

  doc.text("Delivery Charges:", summaryX + 12, finalY + 40);
  doc.setTextColor(5, 150, 105);
  doc.text(
    shippingCharge === 0 ? "FREE (Rs. 0.00)" : formatINR(shippingCharge),
    summaryX + summaryWidth - 12,
    finalY + 40,
    { align: "right" },
  );

  doc.setDrawColor(203, 213, 225);
  doc.line(
    summaryX + 12,
    finalY + 52,
    summaryX + summaryWidth - 12,
    finalY + 52,
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("Grand Total:", summaryX + 12, finalY + 71);
  doc.text(formatINR(grandTotal), summaryX + summaryWidth - 12, finalY + 71, {
    align: "right",
  });

  if (isAdminCopy) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text("Authorized Signatory", margin, finalY + 60);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text("ShopSphere Store Administration", margin, finalY + 74);
  }

  // 5. Footer Note
  const footerY = doc.internal.pageSize.getHeight() - 42;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    isAdminCopy
      ? "ShopSphere Electronics · Official Customer Bill generated from Store Admin Portal."
      : "Thank you for shopping with ShopSphere. This is a computer-generated invoice.",
    pageWidth / 2,
    footerY,
    { align: "center" },
  );

  const fileTag = String(order._id || "receipt")
    .slice(-8)
    .toUpperCase();
  doc.save(
    isAdminCopy
      ? `ShopSphere-Bill-${fileTag}.pdf`
      : `ShopSphere-Invoice-${fileTag}.pdf`,
  );
}

export function downloadOrderInvoicePdf(order) {
  renderOrderPdf(order, { isAdminCopy: false });
}

export function downloadAdminOrderBillPdf(order) {
  renderOrderPdf(order, { isAdminCopy: true });
}
