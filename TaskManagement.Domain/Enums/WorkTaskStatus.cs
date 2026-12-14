namespace TaskManagement.Domain.Enums;

public enum WorkTaskStatus : byte
{
    Created = 0, // mới tạo task
    Assigned = 1, // đã giao task
    Submitted = 2, // đã nộp kết quả (kèm proof/ link) 
    Approved = 3, // xác nhận nhiệm thu
    Rejected = 4, // từ chối , yêu cầu hoàn thành lại
    Cancelled = 5, // Đã hủy
    InProgress = 6, // Nhân viên đã xác nhận nhận việc và đang thực hiện
    Declined = 7, // Nhân viên từ chối nhận việc kèm lý do
}