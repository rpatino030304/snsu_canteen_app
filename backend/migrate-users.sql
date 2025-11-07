-- Migration script to rename students table to users and add role column
-- Run this script to update existing database

USE `snsu_canteen`;

-- Rename students table to users
RENAME TABLE `students` TO `users`;

-- Add role column to users table
ALTER TABLE `users` ADD COLUMN `role` ENUM('STUDENT', 'STAFF', 'ADMIN') NOT NULL DEFAULT 'STUDENT' AFTER `name`;

-- Update all existing users to have STUDENT role
UPDATE `users` SET `role` = 'STUDENT' WHERE `role` IS NULL;

-- Create static admin user (email: admin, password: admin)
INSERT INTO `users` (`id`, `email`, `password`, `name`, `role`, `balance`) 
VALUES ('admin-001', 'admin', 'admin', 'System Administrator', 'ADMIN', 0.00)
ON DUPLICATE KEY UPDATE `role` = 'ADMIN';

-- Update foreign key constraint in orders table
ALTER TABLE `orders` DROP FOREIGN KEY `orders_ibfk_1`;
ALTER TABLE `orders` ADD CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE CASCADE;
