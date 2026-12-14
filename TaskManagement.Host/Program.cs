using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using TaskManagement.Application.Services;
using TaskManagement.Domain.Entities;
using TaskManagement.Host.Middlewares;
using TaskManagement.Host.Security;
using TaskManagement.Infrastructure;
using TaskManagement.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

// 1. Đăng ký Controllers, MemoryCache (cho Nonce) & OpenAPI (.NET 10)
builder.Services.AddControllers();
builder.Services.AddMemoryCache();
builder.Services.AddOpenApi();

// 2. Đăng ký tầng Application & Infrastructure
builder.Services.AddScoped<IWorkTaskService, WorkTaskService>();
builder.Services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
builder.Services.AddInfrastructure(builder.Configuration);

// 3. Cấu hình CORS cho phép Angular (http://localhost:4200) gọi API
builder.Services.AddCors(options =>
{
    options.AddPolicy("AngularClient", policy =>
    {
        policy.WithOrigins("http://localhost:4200")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// 4. Cấu hình xác thực JWT Bearer
var jwtKey = builder.Configuration["Jwt:SecretKey"]!;
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters()
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

// 5. Pipeline Middleware
app.UseMiddleware<GlobalExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("AngularClient");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// 6. Tự động seed tài khoản mẫu (Admin & Nhân viên) nếu bảng users trống
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.CanConnect() && !db.Users.Any())
    {
        var hasher = new PasswordHasher<AppUser>();
        var admin = new AppUser("admin", "", "Nguyễn Quản Lý", "Admin", "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266");
        var nv1 = new AppUser("nhanvien1", "", "Trần Nhân Viên 1", "Employee", "0x70997970c51812dc3a010c7d01b50e0d17dc79c8");
        var nv2 = new AppUser("nhanvien2", "", "Lê Nhân Viên 2", "Employee", "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc");

        db.Users.AddRange(
            new AppUser("admin", hasher.HashPassword(admin, "123456"), "Nguyễn Quản Lý", "Admin", "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266"),
            new AppUser("nhanvien1", hasher.HashPassword(nv1, "123456"), "Trần Nhân Viên 1", "Employee", "0x70997970c51812dc3a010c7d01b50e0d17dc79c8"),
            new AppUser("nhanvien2", hasher.HashPassword(nv2, "123456"), "Lê Nhân Viên 2", "Employee", "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc")
        );
        db.SaveChanges();
    }
}

app.Run();
