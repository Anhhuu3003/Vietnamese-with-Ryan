-- ==============================================================
-- Migration: Add course_colors table for teacher color palette management
-- ==============================================================

CREATE TABLE IF NOT EXISTS course_colors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    hex TEXT NOT NULL UNIQUE,
    is_default BOOLEAN DEFAULT false,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Bật RLS
ALTER TABLE course_colors ENABLE ROW LEVEL SECURITY;

-- Cho phép đọc công khai
CREATE POLICY IF NOT EXISTS "Allow public read on course_colors"
    ON course_colors FOR SELECT
    USING (true);

-- Cho phép giáo viên xác thực thêm/sửa/xoá
CREATE POLICY IF NOT EXISTS "Allow authenticated teachers to manage course_colors"
    ON course_colors FOR ALL
    USING (true);

-- Chèn bảng màu khởi tạo chuẩn MD3 và thương hiệu
INSERT INTO course_colors (name, hex, is_default, order_index) VALUES
    ('Đỏ thương hiệu (Brand Red)', '#ab2124', true, 1),
    ('Vàng thương hiệu (Brand Yellow)', '#ffc000', false, 2),
    ('Xanh dương Google (Blue)', '#1a73e8', false, 3),
    ('Xanh lá cây (Green)', '#1e8e3e', false, 4),
    ('Tím hoàng gia (Purple)', '#9334e6', false, 5),
    ('Cam rực rỡ (Orange)', '#e37400', false, 6),
    ('Xanh lơ biển (Teal)', '#12b5cb', false, 7),
    ('Hồng phong lan (Pink)', '#e52592', false, 8),
    ('Xám thanh lịch (Slate)', '#5f6368', false, 9)
ON CONFLICT (hex) DO NOTHING;
