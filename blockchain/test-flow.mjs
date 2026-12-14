import { ethers } from "ethers";

// Đảm bảo đúng cổng Backend .NET đang chạy
const BASE_URL = "http://localhost:5187";

const PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const wallet = new ethers.Wallet(PRIVATE_KEY);

async function runTest() {
    console.log("1. Đang dùng ví:", wallet.address);

    // B1: Lấy Nonce từ Backend
    const nonceRes = await fetch(`${BASE_URL}/api/auth/nonce/${wallet.address}`);
    const nonceData = await nonceRes.json();
    console.log("2. Nhận Nonce/Message:", nonceData);

    const messageToSign = nonceData.messageToSign;
    if (!messageToSign) {
        throw new Error("Không tìm thấy trường messageToSign trong response!");
    }
    const signature = await wallet.signMessage(messageToSign);

    // B2: Gửi chữ ký lên để lấy JWT Token
    const authRes = await fetch(`${BASE_URL}/api/auth/verify-signature`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            walletAddress: wallet.address,
            signature: signature
        })
    });

    if (!authRes.ok) {
        console.error("Lỗi đăng nhập:", authRes.status, await authRes.text());
        return;
    }

    const authData = await authRes.json();
    const token = authData.accessToken || authData.token;
    console.log("3. Đăng nhập thành công! Token:", token?.slice(0, 25) + "...");

    // B3: Tạo 1 Task mẫu
    const createRes = await fetch(`${BASE_URL}/api/tasks`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
            code: "TASK-001",
            title: "Hoàn thành đồ án Blockchain",
            description: "Test tạo task và ghi Audit Trail lên Hardhat",
            dueDate: new Date(Date.now() + 86400000).toISOString()
        })
    });

    if (!createRes.ok) {
        console.error("Lỗi tạo Task:", createRes.status, await createRes.text());
        return;
    }

    const createdTask = await createRes.json();
    console.log("4. Đã tạo Task:", createdTask);

    // B4: Kiểm chứng tính toàn vẹn trên Blockchain
    const verifyRes = await fetch(`${BASE_URL}/api/tasks/${createdTask.id}/verify-integrity`, {
        headers: { "Authorization": `Bearer ${token}` }
    });

    if (!verifyRes.ok) {
        console.error("Lỗi Verify:", verifyRes.status, await verifyRes.text());
        return;
    }

    const verifyData = await verifyRes.json();
    console.log("5. Kết quả Verify lần 1 (Dữ liệu sạch):", verifyData);
}

runTest().catch(console.error);