using TaskManagement.Domain.Common;
using TaskManagement.Domain.Enums;

namespace TaskManagement.Domain.Entities;

public class WorkTask : BaseEntity
{
    public string Code { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public string CreatorWallet { get; private set; } = string.Empty;
    public string? AssigneeWallet { get; private set; }
    public WorkTaskStatus Status { get; private set; }
    public DateTime DueDate { get; private set; }
    public string? ResultProofUrl { get; private set; } // Link kết quả hoặc IPFS hash
    public string? RejectReason { get; private set; }
    
    // Các trường phục vụ Blockchain Audit & Verification 
    public string DataHash { get; private set; } = string.Empty;
    public string? LastTransactionHash { get; private set; }
    public bool IsSyncedOnChain { get; private set; }
    
    // Navigation property lưu lịch sử Audit
    private readonly List<TaskAuditLog> _auditLogs = []; // danh sách chứa lịch sử bản ghi của công việc
    public IReadOnlyCollection<TaskAuditLog> AuditLogs => _auditLogs.AsReadOnly(); 
    // chỉ được phép đọc _auditLogs (n) k được phép add từ bên ngoài vào
    
    // Constructor rỗng cho EF Core
    private WorkTask() { }

    public WorkTask(string code, string title, string? description, string creatorWallet, DateTime dueDate)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new DomainExceptions("Mã công việc không được để trống.");
        if (string.IsNullOrWhiteSpace(title))
            throw new DomainExceptions("Tiêu đề công việc không được để trống.");
        if (dueDate <= DateTime.UtcNow)
            throw new DomainExceptions("Hạn hoàn thành phải lớn hơn thời gian hiện tại.");

        Id = Guid.NewGuid();
        Code = code.Trim().ToUpperInvariant();
        Title = title.Trim();
        Description = description?.Trim();
        CreatorWallet = NormalizeWallet(creatorWallet);
        Status = WorkTaskStatus.Created;
        DueDate = dueDate;
        IsSyncedOnChain = false;
        // Dữ liệu chưa dc đồng bộ / ghi nhanaj lên Blockchain Ethereum
        SetCreatedAudit(CreatorWallet);
    }
    
    private void EnsureCallerIsCreator(string callerWallet)
    {
        if (CreatorWallet != NormalizeWallet(callerWallet))
            throw new DomainExceptions("Chỉ người tạo công việc mới có quyền thực hiện thao tác này.", "UNAUTHORIZED_WALLET");
    }

    private void EnsureCallerIsAssignee(string callerWallet)
    {
        if (AssigneeWallet != NormalizeWallet(callerWallet))
            throw new DomainExceptions("Chỉ người được giao việc mới có quyền nộp kết quả.", "UNAUTHORIZED_WALLET");
    }
    
    public void SetComputedHash(string dataHash)
    {
        DataHash = dataHash;
    }

    private void MarkAsUnsynced(string callerWallet)
    {
        IsSyncedOnChain = false;
        SetUpdatedAudit(callerWallet);
    }
    
    // RULE 1: Cập nhật thông tin cơ bản (Chỉ người tạo mới được sửa khi chưa hoàn thành/hủy)
    public void UpdateInfo(string title, string? description, DateTime dueDate, string callerWallet)
    {
        EnsureCallerIsCreator(callerWallet);
        if (Status is WorkTaskStatus.Approved or WorkTaskStatus.Cancelled)
        {
            throw new DomainExceptions("Không thể chỉnh sửa công việc đã nghiệm thu hoặc đã hủy.");
        }
        if (string.IsNullOrWhiteSpace(title))
            throw new DomainExceptions("Tiêu đề công việc không được để trống.");
        if (dueDate <= DateTime.UtcNow)
            throw new DomainExceptions("Hạn hoàn thành phải lớn hơn thời gian hiện tại.");

        Title = title.Trim();
        Description = description?.Trim();
        DueDate = dueDate;

        MarkAsUnsynced(callerWallet);
    }
    
    // RULE 2: Giao việc (Từ Created hoặc Declined -> Assigned)
    public void AssignTask(string assigneeWallet, string callerWallet)
    {
        EnsureCallerIsCreator(callerWallet);
        if (Status is not (WorkTaskStatus.Created or WorkTaskStatus.Declined))
            throw new DomainExceptions("Chỉ có thể giao việc khi công việc đang ở trạng thái Mới tạo hoặc bị Nhân viên từ chối.");

        AssigneeWallet = NormalizeWallet(assigneeWallet); // gán người dc giao việc
        RejectReason = null;
        Status = WorkTaskStatus.Assigned;

        MarkAsUnsynced(callerWallet);
    }

    // RULE 2.1: Nhân viên xác nhận nhận việc (Từ Assigned -> InProgress)
    public void AcceptTask(string callerWallet)
    {
        EnsureCallerIsAssignee(callerWallet);
        if (Status != WorkTaskStatus.Assigned)
            throw new DomainExceptions("Chỉ có thể xác nhận khi công việc đang chờ bạn nhận.");

        RejectReason = null;
        Status = WorkTaskStatus.InProgress;
        MarkAsUnsynced(callerWallet);
    }

    // RULE 2.2: Nhân viên từ chối nhận việc kèm lý do (Từ Assigned -> Declined)
    public void DeclineTask(string reason, string callerWallet)
    {
        EnsureCallerIsAssignee(callerWallet);
        if (Status != WorkTaskStatus.Assigned)
            throw new DomainExceptions("Chỉ có thể từ chối khi công việc đang chờ bạn nhận.");
        if (string.IsNullOrWhiteSpace(reason))
            throw new DomainExceptions("Vui lòng nhập lý do cụ thể khi từ chối công việc.");

        RejectReason = reason.Trim();
        Status = WorkTaskStatus.Declined;
        MarkAsUnsynced(callerWallet);
    }
    
    // RULE 2.3: Bàn giao công việc cho nhân viên khác (Từ Assigned / InProgress / Rejected -> Assigned)
    public void HandoverTask(string newAssigneeWallet, string reason, string callerWallet)
    {
        EnsureCallerIsCreator(callerWallet);
        if (Status is not (WorkTaskStatus.Assigned or WorkTaskStatus.InProgress or WorkTaskStatus.Rejected))
            throw new DomainExceptions("Chỉ có thể bàn giao khi công việc đang giao, đang thực hiện hoặc bị từ chối kết quả.");
        if (string.IsNullOrWhiteSpace(reason))
            throw new DomainExceptions("Vui lòng nhập lý do bàn giao công việc.");

        var normalizedNew = NormalizeWallet(newAssigneeWallet);
        if (string.Equals(AssigneeWallet, normalizedNew, StringComparison.OrdinalIgnoreCase))
            throw new DomainExceptions("Người nhận bàn giao phải khác nhân viên hiện tại.");

        AssigneeWallet = normalizedNew;
        RejectReason = $"[Bàn giao] {reason.Trim()}";
        Status = WorkTaskStatus.Assigned;

        MarkAsUnsynced(callerWallet);
    }
    
    // RULE 3: Nộp kết quả công việc (Từ InProgress hoặc Rejected -> Submitted)
    public void SubmitWork(string proofUrl, string callerWallet)
    {
        EnsureCallerIsAssignee(callerWallet);
        if (Status is not (WorkTaskStatus.InProgress or WorkTaskStatus.Rejected))
            throw new DomainExceptions("Bạn cần xác nhận nhận việc trước khi nộp kết quả.");
        if (string.IsNullOrWhiteSpace(proofUrl))
            throw new DomainExceptions("Phải đính kèm đường dẫn hoặc mã IPFS bằng chứng hoàn thành.");

        ResultProofUrl = proofUrl.Trim();
        RejectReason = null;
        Status = WorkTaskStatus.Submitted;

        MarkAsUnsynced(callerWallet);
    }
    
    // RULE 3.5: Nhân viên tự xác nhận hoàn thành công việc trực tiếp (Từ InProgress hoặc Rejected -> Approved)
    public void CompleteWork(string callerWallet)
    {
        EnsureCallerIsAssignee(callerWallet);
        if (Status is not (WorkTaskStatus.InProgress or WorkTaskStatus.Rejected))
            throw new DomainExceptions("Bạn cần xác nhận nhận việc trước khi đánh dấu hoàn thành.");

        RejectReason = null;
        Status = WorkTaskStatus.Approved;
        MarkAsUnsynced(callerWallet);
    }

    // RULE 4: Nghiệm thu công việc (Từ Submitted -> Approved)
    public void ApproveWork(string callerWallet)
    {
        EnsureCallerIsCreator(callerWallet);
        if (Status != WorkTaskStatus.Submitted)
            throw new DomainExceptions("Công việc phải được nộp kết quả trước khi nghiệm thu.");

        Status = WorkTaskStatus.Approved;
        MarkAsUnsynced(callerWallet);
    }
    
    // RULE 5: Từ chối kết quả (Từ Submitted -> Rejected)
    public void RejectWork(string reason, string callerWallet)
    {
        EnsureCallerIsCreator(callerWallet);
        if (Status != WorkTaskStatus.Submitted)
            throw new DomainExceptions("Chỉ có thể từ chối khi công việc đang chờ nghiệm thu.");
        if (string.IsNullOrWhiteSpace(reason))
            throw new DomainExceptions("Vui lòng nhập lý do từ chối kết quả.");

        RejectReason = reason.Trim();
        Status = WorkTaskStatus.Rejected;
        MarkAsUnsynced(callerWallet);
    }

    // RULE 5.5: Hủy công việc (Chỉ người tạo được hủy khi chưa nghiệm thu hoặc chưa hủy)
    public void CancelTask(string callerWallet)
    {
        EnsureCallerIsCreator(callerWallet);
        if (Status is WorkTaskStatus.Approved or WorkTaskStatus.Cancelled)
            throw new DomainExceptions("Không thể hủy công việc đã nghiệm thu hoặc đã hủy.");

        Status = WorkTaskStatus.Cancelled;
        MarkAsUnsynced(callerWallet);
    }
    
    // RULE 6: Ghi nhận mã Hash và kết quả đồng bộ Blockchain
    public void ApplyBlockchainAudit(string dataHash, string txHash, long blockNumber, string actorWallet)
    {
        DataHash = dataHash;
        LastTransactionHash = txHash;
        IsSyncedOnChain = true;

        _auditLogs.Add(new TaskAuditLog(Id, Status, dataHash, txHash, blockNumber, actorWallet));
    }
}

//IPFS = InterPlanetary File System
//IPFS là hệ thống lưu trữ và chia sẻ dữ liệu phi tập trung.
//Ví dụ người dùng hoàn thành một công việc và đính kèm báo cáo:
// 1. Người dùng tải báo cáo lên IPFS.
// 2. IPFS trả về CID.
// 3. Backend lưu CID vào PostgreSQL.
// 4. Backend tạo hash của dữ liệu công việc và ghi hash lên Ethereum.
// 5. Khi cần kiểm chứng, hệ thống lấy dữ liệu và so sánh hash với bằng chứng đã ghi trên Blockchain.