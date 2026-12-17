    using System.Text;

    namespace TaskManagement.Domain.Common;

    public abstract class BaseEntity
    {
        public Guid Id { get; set; }
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow; 
        public string? CreatedByWallet { get;  protected set; } //Địa chỉ ví người tạo
        
        public DateTime UpdatedAt { get; set; } 
        public  string? UpdatedByWallet { get;  protected set; } // Địa chỉ ví của người cập nhật công vệc
        
        public bool IsDeleted { get; set; }

        public void SetCreatedAudit(string walletAddress)
        {
            CreatedAt = DateTime.UtcNow;
            CreatedByWallet = NormalizeWallet(walletAddress);
        }

        //ghi nhận ai là người tạo ra một bản ghi và thời điểm bản ghi đó được tạo
        public void SetUpdatedAudit(string walletAddress)
        {
            UpdatedAt = DateTime.UtcNow;
            UpdatedByWallet = NormalizeWallet(walletAddress);
        }
        
        public void SorfDelete(string walletAddress)
        {
            IsDeleted = true;
            SetUpdatedAudit(walletAddress);
        }

        protected static string NormalizeWallet(string walletAddress) // chuẩn hóa ví
        {
            if (string.IsNullOrWhiteSpace(walletAddress))
            {
                throw new ArgumentException(
                    "Địa chỉ ví không được để trống!",
                    nameof(walletAddress));
            }
            return walletAddress.Trim().ToLowerInvariant();
        }
    }