/**
 * Ready-made requests for the filter builder. Picking one fills the request box, where
 * it can still be edited, so an example teaches how to ask rather than being a fixed
 * preset.
 */

export interface FilterIdea {
  label: string;
  request: string;
}

const VI: FilterIdea[] = [
  { label: "Viết gọn, đúng chính tả", request: "Sửa chính tả và dấu câu, bỏ từ thừa và chỗ nói lặp, viết gọn mà vẫn đủ ý." },
  { label: "Email lịch sự", request: "Viết lại thành email lịch sự, có lời chào và lời kết, chia đoạn ngắn." },
  { label: "Gạch đầu dòng", request: "Tóm lại thành các gạch đầu dòng ngắn, mỗi dòng một ý." },
  { label: "Danh sách việc cần làm", request: "Tách thành danh sách việc cần làm, ghi rõ ai làm và khi nào nếu tôi có nói." },
  { label: "Tin nhắn thân mật", request: "Viết lại thành tin nhắn ngắn, thân mật, tự nhiên như đang nhắn cho bạn bè." },
  { label: "Dịch sang tiếng Anh", request: "Dịch sang tiếng Anh tự nhiên, giữ nguyên tên riêng. Chỉ trả về bản tiếng Anh." },
];

const EN: FilterIdea[] = [
  { label: "Short and correct", request: "Fix spelling and punctuation, drop filler words and repeats, keep it short without losing anything I said." },
  { label: "Polite email", request: "Rewrite as a polite email with a greeting and a sign-off, in short paragraphs." },
  { label: "Bullet points", request: "Turn it into short bullet points, one idea per line." },
  { label: "To-do list", request: "Split it into a to-do list, with who does it and when if I say so." },
  { label: "Casual message", request: "Rewrite as a short, friendly message, the way I would text a friend." },
  { label: "To Vietnamese", request: "Translate into natural Vietnamese and keep names as they are. Return only the Vietnamese." },
];

export const filterIdeas = (lang: string): FilterIdea[] => (lang === "vi" ? VI : EN);
