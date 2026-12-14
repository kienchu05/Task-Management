namespace TaskManagement.Host.Contracts;

public record NonceResponse(
    string WalletAddress,
    string Nonce,
    string MessageToSign
);

//MessageToSign
//có : "Login TaskManagement - Nonce: 123"
// -> Băm message theo quy tắc Ethereum (EIP-191)
//có : Message Hash
// -> Dùng PrivateKey_A ký hash bằng ECDSA
//có : Signature (r, s, v)

// Luồng : 
//Frontend kết nối MetaMask
// Người dùng chọn ví, Frontend lấy địa chỉ:
// 0xAAA123

// Frontend yêu cầu Backend cấp Nonce
// POST /api/auth/nonce
// {
//     "walletAddress": "0xAAA123"
// }

// Backend tạo Nonce và MessageToSign
// Ví dụ:
// Nonce: 8f92a71bc345
// Backend tạo thông điệp:
// Đăng nhập TaskManagement
// Wallet: 0xAAA123
// Nonce: 8f92a71bc345

// Backend lưu Nonce vào Redis hoặc Database, kèm ví và thời hạn sử dụng.
// Backend trả NonceResponse cho Frontend

// {
//     "walletAddress": "0xAAA123",
//     "nonce": "8f92a71bc345",
//     "messageToSign": "Đăng nhập TaskManagement\nWallet: 0xAAA123\nNonce: 8f92a71bc345" (Đây là thông điệp)
// }

// Frontend yêu cầu MetaMask ký MessageToSign
// const signature = await signer.signMessage(
//     response.messageToSign);

// MetaMask hiển thị yêu cầu ký. Người dùng xác nhận.
// MetaMask tạo chữ ký
// Sử dụng Private Key bên trong ví để ký thông điệp.
// Signature: 0x8a72f3b9...
// Private Key không được gửi cho Frontend hoặc Backend.

// Frontend gửi chữ ký về Backend
// POST /api/auth/verify
// {
//     "walletAddress": "0xAAA123",
//     "signature": "0x8a72f3b9..."
// }

// Backend xác minh chữ ký
// - Lấy Nonce đã lưu của ví.
// - Kiểm tra Nonce còn hạn và chưa sử dụng.
// - Dựng lại chính xác MessageToSign.
// - Dùng MessageToSign và Signature để khôi phục địa chỉ ví.
// - So sánh địa chỉ khôi phục với địa chỉ ví đăng nhập.
// - Đánh dấu Nonce đã sử dụng.

// Ví dụ:
// WalletAddress:   0xAAA123
// RecoveredAddress: 0xAAA123
// Chữ ký hợp lệ

// Backend tạo JWT
//     Gọi class JwtTokenGenerator mà bạn đã xây dựng:
// var token = jwtTokenGenerator.GenerateToken(
//     walletAddress
// );
// Backend trả JWT về Frontend.