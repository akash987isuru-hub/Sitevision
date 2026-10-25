-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Sep 10, 2026 at 10:10 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `construction_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `client_material_reports`
--

CREATE TABLE `client_material_reports` (
  `id` int(11) NOT NULL,
  `project_request_id` int(11) NOT NULL,
  `client_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `supervisor_user_id` int(11) DEFAULT NULL,
  `title` varchar(200) NOT NULL DEFAULT 'Material Quotation Report',
  `material_subtotal` decimal(15,2) NOT NULL DEFAULT 0.00,
  `additional_charges_total` decimal(15,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `estimated_working_days` int(11) DEFAULT NULL,
  `company_note` text DEFAULT NULL,
  `client_note` text DEFAULT NULL,
  `status` enum('draft','sent','accepted','rejected') NOT NULL DEFAULT 'draft',
  `revision_number` int(11) NOT NULL DEFAULT 1,
  `client_requested_start_date` date DEFAULT NULL,
  `company_confirmed_start_date` date DEFAULT NULL,
  `start_schedule_status` enum('not_requested','pending_company_confirmation','confirmed','reschedule_requested','cancelled') NOT NULL DEFAULT 'not_requested',
  `client_start_note` text DEFAULT NULL,
  `company_start_note` text DEFAULT NULL,
  `start_requested_at` datetime DEFAULT NULL,
  `start_confirmed_at` datetime DEFAULT NULL,
  `sent_at` datetime DEFAULT NULL,
  `supervisor_sent_at` datetime DEFAULT NULL,
  `accepted_at` datetime DEFAULT NULL,
  `rejected_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `client_material_report_charges`
--

CREATE TABLE `client_material_report_charges` (
  `id` int(11) NOT NULL,
  `report_id` int(11) NOT NULL,
  `charge_type` enum('labour','equipment','transport','service','site_preparation','other') NOT NULL,
  `charge_name` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `quantity` decimal(12,2) NOT NULL DEFAULT 1.00,
  `unit` varchar(50) DEFAULT NULL,
  `unit_price` decimal(15,2) NOT NULL DEFAULT 0.00,
  `line_total` decimal(15,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `client_material_report_items`
--

CREATE TABLE `client_material_report_items` (
  `id` int(11) NOT NULL,
  `report_id` int(11) NOT NULL,
  `decision_id` int(11) NOT NULL,
  `quote_id` int(11) NOT NULL,
  `quote_item_id` int(11) NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `supplier_name_snapshot` varchar(150) NOT NULL,
  `stage_material_id` int(11) NOT NULL,
  `stage_order` int(11) NOT NULL,
  `stage_name` varchar(150) NOT NULL,
  `item_name_snapshot` varchar(150) NOT NULL,
  `requested_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `selected_now_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `selected_later_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `unit` varchar(50) NOT NULL,
  `unit_price` decimal(15,2) NOT NULL DEFAULT 0.00,
  `line_total` decimal(15,2) NOT NULL DEFAULT 0.00,
  `availability_status` enum('full','partial','later','cannot_supply') NOT NULL DEFAULT 'full',
  `delivery_working_days` int(11) DEFAULT NULL,
  `later_supply_note` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `company_collaborated_suppliers`
--

CREATE TABLE `company_collaborated_suppliers` (
  `id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `supplier_user_id` int(11) DEFAULT NULL,
  `supplier_name` varchar(150) NOT NULL,
  `supplier_email` varchar(150) DEFAULT NULL,
  `supplier_location` varchar(200) DEFAULT NULL,
  `collaboration_status` enum('listed','registered') NOT NULL DEFAULT 'listed',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `company_material_advances`
--

CREATE TABLE `company_material_advances` (
  `id` int(11) NOT NULL,
  `report_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `client_id` int(11) NOT NULL,
  `amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `recovered_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `remaining_recoverable` decimal(15,2) NOT NULL DEFAULT 0.00,
  `status` enum('active','partially_recovered','recovered','cancelled') NOT NULL DEFAULT 'active',
  `note` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `company_supplier_quote_item_decisions`
--

CREATE TABLE `company_supplier_quote_item_decisions` (
  `id` int(11) NOT NULL,
  `project_request_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `quote_id` int(11) NOT NULL,
  `quote_item_id` int(11) NOT NULL,
  `stage_material_id` int(11) NOT NULL,
  `decision` enum('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
  `selected_now_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `selected_later_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `company_note` text DEFAULT NULL,
  `decided_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `accepted_stage_material_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Triggers `company_supplier_quote_item_decisions`
--
DELIMITER $$
CREATE TRIGGER `bi_csqid_sync_accepted_material` BEFORE INSERT ON `company_supplier_quote_item_decisions` FOR EACH ROW BEGIN
  SET NEW.`accepted_stage_material_id` = CASE
    WHEN NEW.`decision` = 'accepted' THEN NEW.`stage_material_id`
    ELSE NULL
  END;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `bu_csqid_sync_accepted_material` BEFORE UPDATE ON `company_supplier_quote_item_decisions` FOR EACH ROW BEGIN
  SET NEW.`accepted_stage_material_id` = CASE
    WHEN NEW.`decision` = 'accepted' THEN NEW.`stage_material_id`
    ELSE NULL
  END;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `contact_inquiries`
--

CREATE TABLE `contact_inquiries` (
  `id` int(11) NOT NULL,
  `sender_user_id` int(11) DEFAULT NULL,
  `sender_name` varchar(100) NOT NULL,
  `sender_email` varchar(150) NOT NULL,
  `recipient_role` enum('admin','construction_company','supplier','general') NOT NULL DEFAULT 'admin',
  `recipient_user_id` int(11) DEFAULT NULL,
  `subject` varchar(200) NOT NULL,
  `message` text NOT NULL,
  `status` enum('new','read','replied','closed') NOT NULL DEFAULT 'new',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `hardware_items`
--

CREATE TABLE `hardware_items` (
  `id` int(11) NOT NULL,
  `item_name` varchar(150) NOT NULL,
  `category` varchar(100) NOT NULL,
  `default_unit` varchar(50) NOT NULL DEFAULT 'pcs',
  `description` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `hardware_items`
--

INSERT INTO `hardware_items` (`id`, `item_name`, `category`, `default_unit`, `description`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'None', 'No Material Required', 'none', 'Use this when no hardware or material is required for the selected stage. Supervisor must explain why.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(2, 'Cement', 'Binding Material', 'bags', 'Used for concrete, plastering, block work, and foundation work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(3, 'White Cement', 'Binding Material', 'bags', 'Used for tile joints, finishing, and decorative work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(4, 'Lime', 'Binding Material', 'bags', 'Used for plastering and masonry work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(5, 'Tile Adhesive', 'Binding Material', 'bags', 'Used for fixing wall and floor tiles.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(6, 'Tile Grout', 'Binding Material', 'bags', 'Used to fill gaps between tiles.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(7, 'Concrete Additive', 'Binding Material', 'liters', 'Used to improve concrete strength, setting time, or workability.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(8, 'River Sand', 'Aggregate', 'cubes', 'Clean sand used for concrete, plastering, and masonry work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(9, 'M Sand', 'Aggregate', 'cubes', 'Manufactured sand used as an alternative to river sand.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(10, 'Washed Sand', 'Aggregate', 'cubes', 'Used for plastering and finishing work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(11, 'Metal 3/4', 'Aggregate', 'cubes', 'Coarse aggregate used for concrete work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(12, 'Metal 1/2', 'Aggregate', 'cubes', 'Aggregate used for concrete and finishing mixes.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(13, 'Metal Chips', 'Aggregate', 'cubes', 'Small aggregate used for concrete, paving, and finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(14, 'ABC Aggregate', 'Aggregate', 'cubes', 'Used for floor base, road base, and compacted base preparation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(15, 'Quarry Dust', 'Aggregate', 'cubes', 'Used for paving, block laying, and base preparation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(16, 'Soil Filling Material', 'Filling Material', 'cubes', 'Used for land filling and level correction.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(17, 'Gravel', 'Aggregate', 'cubes', 'Used for drainage, filling, and base preparation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(18, 'Rubble Stone', 'Stone', 'loads', 'Used for foundation and retaining wall work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(19, 'Boulders', 'Stone', 'loads', 'Used for heavy foundation and retaining structures.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(20, 'Granite Stone', 'Stone', 'pcs', 'Used for durable outdoor or decorative construction work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(21, 'Paving Stone', 'Stone', 'pcs', 'Used for outdoor paving and landscaping.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(22, 'Red Bricks', 'Masonry', 'pcs', 'Used for wall construction.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(23, 'Cement Blocks', 'Masonry', 'pcs', 'Used for wall construction and partition work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(24, 'Hollow Blocks', 'Masonry', 'pcs', 'Used for lightweight wall construction.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(25, 'Interlock Blocks', 'Masonry', 'pcs', 'Used for paving and outdoor flooring.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(26, 'Ventilation Blocks', 'Masonry', 'pcs', 'Used for ventilation openings and decorative walls.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(27, 'Concrete Lintel', 'Masonry', 'pcs', 'Used above doors and windows for support.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(28, 'Steel Rod 6mm', 'Steel', 'lengths', 'Used for small reinforcement and stirrups.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(29, 'Steel Rod 8mm', 'Steel', 'lengths', 'Used for reinforcement work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(30, 'Steel Rod 10mm', 'Steel', 'lengths', 'Used for slab, beam, and column reinforcement.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(31, 'Steel Rod 12mm', 'Steel', 'lengths', 'Used for main reinforcement work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(32, 'Steel Rod 16mm', 'Steel', 'lengths', 'Used for heavy reinforcement work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(33, 'Steel Rod 20mm', 'Steel', 'lengths', 'Used for heavy structural reinforcement.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(34, 'Binding Wire', 'Steel', 'kg', 'Used to tie reinforcement steel bars.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(35, 'GI Wire', 'Steel', 'kg', 'Used for tying, fencing, and temporary fixing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(36, 'Weld Mesh', 'Steel', 'sheets', 'Used for slabs, fencing, and reinforcement work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(37, 'Expanded Metal Mesh', 'Steel', 'sheets', 'Used for plaster support, fencing, and partitions.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(38, 'Angle Iron', 'Steel', 'lengths', 'Used for frames, supports, and fabrication.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(39, 'Flat Iron', 'Steel', 'lengths', 'Used for fabrication and support work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(40, 'GI Pipe', 'Steel', 'lengths', 'Used for frames, railings, and support structures.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(41, 'MS Plate', 'Steel', 'sheets', 'Used for metal fabrication work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(42, 'Formwork Plywood', 'Formwork', 'sheets', 'Used for concrete shuttering and formwork.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(43, 'Marine Plywood', 'Formwork', 'sheets', 'Used for strong and reusable shuttering work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(44, 'Timber Planks', 'Formwork', 'pcs', 'Used for shuttering, support, and temporary works.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(45, 'Timber Battens', 'Formwork', 'pcs', 'Used for fixing, support, and framework.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(46, 'Shuttering Oil', 'Formwork', 'liters', 'Used to prevent concrete sticking to formwork.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(47, 'Nails', 'Fixing', 'kg', 'Used for timber and formwork fixing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(48, 'Concrete Spacer Blocks', 'Formwork', 'pcs', 'Used to maintain concrete cover for reinforcement.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(49, 'Screws', 'Fixing', 'boxes', 'Used for fixing boards, fittings, and hardware.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(50, 'Wall Plugs', 'Fixing', 'boxes', 'Used for fixing screws into walls.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(51, 'Anchor Bolts', 'Fixing', 'pcs', 'Used for heavy-duty fixing into concrete.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(52, 'Expansion Bolts', 'Fixing', 'pcs', 'Used for fixing steel, frames, and heavy items.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(53, 'Nuts and Bolts', 'Fixing', 'sets', 'Used for joining metal and structural parts.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(54, 'Washers', 'Fixing', 'pcs', 'Used with bolts and screws for secure fixing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(55, 'Self Tapping Screws', 'Fixing', 'boxes', 'Used for metal and sheet fixing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(56, 'Rivets', 'Fixing', 'boxes', 'Used for sheet metal and aluminum fixing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(57, 'Cable Ties', 'Fixing', 'packets', 'Used for organizing and tying cables.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(58, 'Waterproofing Chemical', 'Waterproofing', 'liters', 'Used for slabs, bathrooms, roofs, and wet areas.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(59, 'Bitumen Paint', 'Waterproofing', 'liters', 'Used for waterproofing and damp proofing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(60, 'DPC Sheet', 'Waterproofing', 'rolls', 'Used as damp proof course.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(61, 'Polythene Sheet', 'Waterproofing', 'rolls', 'Used for moisture barrier and protection.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(62, 'Waterproofing Membrane', 'Waterproofing', 'rolls', 'Used for roof slabs and wet areas.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(63, 'Silicone Sealant', 'Waterproofing', 'tubes', 'Used for sealing joints and gaps.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(64, 'PU Sealant', 'Waterproofing', 'tubes', 'Used for flexible sealing of construction joints.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(65, 'Acrylic Sealant', 'Waterproofing', 'tubes', 'Used for sealing cracks and gaps before painting.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(66, 'PVC Pipe 1/2 inch', 'Plumbing', 'lengths', 'Used for water supply lines.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(67, 'PVC Pipe 3/4 inch', 'Plumbing', 'lengths', 'Used for water supply lines.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(68, 'PVC Pipe 1 inch', 'Plumbing', 'lengths', 'Used for main water supply lines.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(69, 'PVC Pipe 1 1/2 inch', 'Plumbing', 'lengths', 'Used for drainage and plumbing lines.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(70, 'PVC Pipe 2 inch', 'Plumbing', 'lengths', 'Used for drainage lines.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(71, 'PVC Pipe 4 inch', 'Plumbing', 'lengths', 'Used for main drainage and sewer lines.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(72, 'PVC Elbow', 'Plumbing', 'pcs', 'Used for pipe direction changes.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(73, 'PVC Tee', 'Plumbing', 'pcs', 'Used for pipe branching.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(74, 'PVC Coupler', 'Plumbing', 'pcs', 'Used for joining PVC pipes.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(75, 'PVC Reducer', 'Plumbing', 'pcs', 'Used to connect pipes of different sizes.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(76, 'PVC End Cap', 'Plumbing', 'pcs', 'Used to close pipe ends.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(77, 'PVC Solvent Cement', 'Plumbing', 'bottles', 'Used for bonding PVC pipe joints.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(78, 'PPR Pipe', 'Plumbing', 'lengths', 'Used for hot and cold water supply.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(79, 'PPR Elbow', 'Plumbing', 'pcs', 'Used for PPR pipe direction changes.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(80, 'PPR Tee', 'Plumbing', 'pcs', 'Used for PPR pipe branching.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(81, 'Ball Valve', 'Plumbing', 'pcs', 'Used to control water flow.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(82, 'Gate Valve', 'Plumbing', 'pcs', 'Used for water supply control.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(83, 'Stop Cock', 'Plumbing', 'pcs', 'Used for water line control.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(84, 'Water Tap', 'Plumbing', 'pcs', 'Used for water outlets.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(85, 'Flexible Hose', 'Plumbing', 'pcs', 'Used for plumbing fixture connections.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(86, 'Floor Trap', 'Plumbing', 'pcs', 'Used for bathroom and drainage outlets.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(87, 'Gully Trap', 'Plumbing', 'pcs', 'Used for drainage systems.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(88, 'Bottle Trap', 'Plumbing', 'pcs', 'Used below wash basins.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(89, 'Water Tank', 'Plumbing', 'pcs', 'Used for water storage.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(90, 'Water Tank Fittings', 'Plumbing', 'sets', 'Used to connect water tanks to plumbing lines.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(91, 'Wash Basin', 'Sanitary Ware', 'pcs', 'Used in bathrooms and wash areas.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(92, 'Toilet Commode', 'Sanitary Ware', 'pcs', 'Used for bathroom installation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(93, 'Squatting Pan', 'Sanitary Ware', 'pcs', 'Used for bathroom installation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(94, 'Urinal Bowl', 'Sanitary Ware', 'pcs', 'Used for washroom installation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(95, 'Shower Set', 'Sanitary Ware', 'sets', 'Used for bathroom shower installation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(96, 'Bathroom Mixer Tap', 'Sanitary Ware', 'pcs', 'Used for hot and cold water mixing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(97, 'Health Faucet', 'Sanitary Ware', 'pcs', 'Used in bathroom areas.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(98, 'Bathroom Accessories Set', 'Sanitary Ware', 'sets', 'Used for towel bars, soap holders, and fittings.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(99, 'Mirror', 'Sanitary Ware', 'pcs', 'Used for bathroom and dressing areas.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(100, 'Electrical Wire 1.0mm', 'Electrical', 'rolls', 'Used for low load wiring.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(101, 'Electrical Wire 1.5mm', 'Electrical', 'rolls', 'Used for lighting circuits.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(102, 'Electrical Wire 2.5mm', 'Electrical', 'rolls', 'Used for socket circuits.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(103, 'Electrical Wire 4mm', 'Electrical', 'rolls', 'Used for higher load circuits.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(104, 'Electrical Wire 6mm', 'Electrical', 'rolls', 'Used for heavy electrical loads.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(105, 'Earth Wire', 'Electrical', 'rolls', 'Used for electrical grounding.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(106, 'Conduit Pipe', 'Electrical', 'lengths', 'Used to protect electrical wiring.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(107, 'Flexible Conduit', 'Electrical', 'rolls', 'Used to protect wiring in flexible areas.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(108, 'Conduit Bend', 'Electrical', 'pcs', 'Used for conduit pipe turns.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(109, 'Conduit Coupler', 'Electrical', 'pcs', 'Used for joining conduit pipes.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(110, 'Junction Box', 'Electrical', 'pcs', 'Used for electrical wire connections.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(111, 'Switch Box', 'Electrical', 'pcs', 'Used for electrical switch installation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(112, 'Plug Base', 'Electrical', 'pcs', 'Used for socket outlets.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(113, 'Light Switch', 'Electrical', 'pcs', 'Used for controlling lights.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(114, 'Two Way Switch', 'Electrical', 'pcs', 'Used for controlling lights from two places.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(115, 'MCB', 'Electrical', 'pcs', 'Used for circuit protection.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(116, 'RCCB', 'Electrical', 'pcs', 'Used for earth leakage protection.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(117, 'Distribution Board', 'Electrical', 'pcs', 'Used to organize and protect circuits.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(118, 'LED Bulb', 'Electrical', 'pcs', 'Used for lighting.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(119, 'LED Panel Light', 'Electrical', 'pcs', 'Used for ceiling lighting.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(120, 'Tube Light', 'Electrical', 'pcs', 'Used for general lighting.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(121, 'Ceiling Fan', 'Electrical', 'pcs', 'Used for ventilation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(122, 'Exhaust Fan', 'Electrical', 'pcs', 'Used for air ventilation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(123, 'Electrical Tape', 'Electrical', 'rolls', 'Used for wire insulation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(124, 'Cable Clips', 'Electrical', 'packets', 'Used for fixing cables.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(125, 'Floor Tile', 'Finishing', 'boxes', 'Used for floor finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(126, 'Wall Tile', 'Finishing', 'boxes', 'Used for wall finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(127, 'Bathroom Tile', 'Finishing', 'boxes', 'Used for bathroom wall and floor finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(128, 'Outdoor Tile', 'Finishing', 'boxes', 'Used for outdoor floor finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(129, 'Skirting Tile', 'Finishing', 'pcs', 'Used along wall-floor edges.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(130, 'Tile Spacer', 'Finishing', 'packets', 'Used to maintain tile gaps.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(131, 'Tile Trim', 'Finishing', 'lengths', 'Used for tile edge finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(132, 'Granite Slab', 'Finishing', 'sqft', 'Used for countertops, steps, and finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(133, 'Marble Slab', 'Finishing', 'sqft', 'Used for decorative flooring and finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(134, 'Vinyl Flooring', 'Finishing', 'sqft', 'Used for floor covering.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(135, 'Floor Leveling Compound', 'Finishing', 'bags', 'Used to level floors before finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(136, 'Primer Paint', 'Painting', 'liters', 'Used before paint application.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(137, 'Wall Paint', 'Painting', 'liters', 'Used for wall finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(138, 'Weather Shield Paint', 'Painting', 'liters', 'Used for exterior walls.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(139, 'Enamel Paint', 'Painting', 'liters', 'Used for metal and timber surfaces.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(140, 'Wood Preservative', 'Painting', 'liters', 'Used to protect timber surfaces.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(141, 'Thinner', 'Painting', 'liters', 'Used to dilute paint and clean tools.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(142, 'Putty', 'Painting', 'kg', 'Used to smooth wall surfaces before painting.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(143, 'Wall Filler', 'Painting', 'kg', 'Used to fill cracks and surface defects.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(144, 'Paint Brush', 'Painting', 'pcs', 'Used for paint application.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(145, 'Paint Roller', 'Painting', 'pcs', 'Used for wall paint application.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(146, 'Paint Tray', 'Painting', 'pcs', 'Used with paint rollers.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(147, 'Masking Tape', 'Painting', 'rolls', 'Used to protect edges during painting.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(148, 'Sandpaper', 'Painting', 'sheets', 'Used for surface preparation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(149, 'Door Frame', 'Carpentry', 'pcs', 'Used for door installation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(150, 'Door Panel', 'Carpentry', 'pcs', 'Used as room or main entrance doors.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(151, 'Window Frame', 'Carpentry', 'pcs', 'Used for window installation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(152, 'Window Glass', 'Carpentry', 'sqft', 'Used for windows and openings.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(153, 'Aluminium Window Frame', 'Carpentry', 'pcs', 'Used for modern window installation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(154, 'Timber Door', 'Carpentry', 'pcs', 'Used for room and entrance doors.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(155, 'Flush Door', 'Carpentry', 'pcs', 'Used for interior door installation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(156, 'Door Hinges', 'Carpentry', 'pairs', 'Used for fixing doors.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(157, 'Door Lock', 'Carpentry', 'pcs', 'Used for door security.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(158, 'Door Handle', 'Carpentry', 'pcs', 'Used for door operation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(159, 'Tower Bolt', 'Carpentry', 'pcs', 'Used for door and window locking.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(160, 'Aldrop', 'Carpentry', 'pcs', 'Used for door locking.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(161, 'Drawer Slides', 'Carpentry', 'pairs', 'Used for cabinet drawer movement.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(162, 'Cabinet Hinges', 'Carpentry', 'pairs', 'Used for cupboards and cabinets.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(163, 'Plywood Sheet', 'Carpentry', 'sheets', 'Used for cupboards, partitions, and interior work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(164, 'MDF Board', 'Carpentry', 'sheets', 'Used for furniture and interior work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(165, 'Melamine Board', 'Carpentry', 'sheets', 'Used for cupboards and furniture.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(166, 'Wood Glue', 'Carpentry', 'bottles', 'Used for timber and board fixing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(167, 'Roofing Sheet', 'Roofing', 'sheets', 'Used for roof covering.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(168, 'Asbestos Sheet', 'Roofing', 'sheets', 'Used for roof covering where applicable.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(169, 'Zinc Aluminium Sheet', 'Roofing', 'sheets', 'Used for roof covering.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(170, 'Roof Tile', 'Roofing', 'pcs', 'Used for roof covering.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(171, 'Ridge Tile', 'Roofing', 'pcs', 'Used at roof ridge joints.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(172, 'Roof Screw', 'Roofing', 'boxes', 'Used to fix roofing sheets.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(173, 'Roofing Nail', 'Roofing', 'kg', 'Used to fix roof sheets and tiles.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(174, 'Gutter', 'Roofing', 'lengths', 'Used to collect rainwater from roof.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(175, 'Downpipe', 'Roofing', 'lengths', 'Used to carry rainwater down from gutters.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(176, 'Fascia Board', 'Roofing', 'lengths', 'Used for roof edge finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(177, 'Soffit Board', 'Roofing', 'sheets', 'Used for roof underside finishing.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(178, 'Gypsum Board', 'Ceiling', 'sheets', 'Used for ceilings and partitions.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(179, 'Cement Board', 'Ceiling', 'sheets', 'Used for ceilings, partitions, and wet areas.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(180, 'Ceiling Grid', 'Ceiling', 'sets', 'Used for suspended ceiling systems.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(181, 'Ceiling Hanger', 'Ceiling', 'pcs', 'Used for ceiling installation support.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(182, 'Ceiling Angle', 'Ceiling', 'lengths', 'Used for ceiling framework.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(183, 'Partition Board', 'Partition', 'sheets', 'Used for internal partition walls.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(184, 'Wall Panel', 'Partition', 'sheets', 'Used for wall cladding and partitions.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(185, 'Kitchen Sink', 'Kitchen', 'pcs', 'Used for pantry and kitchen installation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(186, 'Sink Mixer Tap', 'Kitchen', 'pcs', 'Used for kitchen sink water supply.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(187, 'Countertop Slab', 'Kitchen', 'sqft', 'Used for pantry and kitchen countertops.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(188, 'Cabinet Handle', 'Kitchen', 'pcs', 'Used for kitchen cabinet doors.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(189, 'Cabinet Lock', 'Kitchen', 'pcs', 'Used for cabinets and cupboards.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(190, 'Safety Helmet', 'Safety', 'pcs', 'Used for worker head protection.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(191, 'Safety Boots', 'Safety', 'pairs', 'Used for worker foot protection.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(192, 'Safety Gloves', 'Safety', 'pairs', 'Used for hand protection.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(193, 'Safety Goggles', 'Safety', 'pcs', 'Used for eye protection.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(194, 'Dust Mask', 'Safety', 'pcs', 'Used for dust protection.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(195, 'Safety Belt', 'Safety', 'pcs', 'Used for height work safety.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(196, 'Warning Tape', 'Safety', 'rolls', 'Used to mark unsafe or restricted areas.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(197, 'Safety Net', 'Safety', 'rolls', 'Used for fall protection and site safety.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(198, 'Reflective Vest', 'Safety', 'pcs', 'Used for worker visibility.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(199, 'Hammer', 'Tools', 'pcs', 'Used for general construction work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(200, 'Masonry Trowel', 'Tools', 'pcs', 'Used for masonry and plastering work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(201, 'Plastering Trowel', 'Tools', 'pcs', 'Used for plaster application.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(202, 'Spirit Level', 'Tools', 'pcs', 'Used for checking level and alignment.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(203, 'Measuring Tape', 'Tools', 'pcs', 'Used for measuring site dimensions.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(204, 'Chisel', 'Tools', 'pcs', 'Used for cutting and shaping masonry or timber.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(205, 'Hand Saw', 'Tools', 'pcs', 'Used for timber cutting.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(206, 'Hacksaw Blade', 'Tools', 'pcs', 'Used for cutting metal and PVC.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(207, 'Screwdriver Set', 'Tools', 'sets', 'Used for fixing screws and hardware.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(208, 'Pliers', 'Tools', 'pcs', 'Used for gripping and cutting wires.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(209, 'Spanner Set', 'Tools', 'sets', 'Used for nuts, bolts, and plumbing fittings.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(210, 'Pipe Wrench', 'Tools', 'pcs', 'Used for plumbing pipe work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(211, 'Paint Scraper', 'Tools', 'pcs', 'Used for surface preparation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(212, 'Bucket', 'Tools', 'pcs', 'Used for carrying water and materials.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(213, 'Wheelbarrow', 'Tools', 'pcs', 'Used for moving materials within the site.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(214, 'Shovel', 'Tools', 'pcs', 'Used for digging and material handling.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(215, 'Hoe', 'Tools', 'pcs', 'Used for mixing and site preparation.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04'),
(216, 'Ladder', 'Tools', 'pcs', 'Used for height access during construction work.', 1, '2026-07-12 09:14:04', '2026-07-12 09:14:04');

-- --------------------------------------------------------

--
-- Table structure for table `labor_attendance`
--

CREATE TABLE `labor_attendance` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `supervisor_user_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `attendance_date` date NOT NULL,
  `total_workers` int(11) NOT NULL DEFAULT 0,
  `present_workers` int(11) NOT NULL DEFAULT 0,
  `absent_workers` int(11) NOT NULL DEFAULT 0,
  `overtime_hours` decimal(5,2) NOT NULL DEFAULT 0.00,
  `note` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `material_report_payments`
--

CREATE TABLE `material_report_payments` (
  `id` int(11) NOT NULL,
  `payment_plan_id` int(11) NOT NULL,
  `report_id` int(11) NOT NULL,
  `project_request_id` int(11) NOT NULL,
  `client_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `supervisor_user_id` int(11) DEFAULT NULL,
  `installment_number` int(11) NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `percentage` decimal(7,2) NOT NULL DEFAULT 0.00,
  `pending_before` decimal(15,2) NOT NULL DEFAULT 0.00,
  `pending_after` decimal(15,2) NOT NULL DEFAULT 0.00,
  `card_holder` varchar(150) NOT NULL,
  `card_last4` varchar(4) NOT NULL,
  `card_expiry` varchar(5) NOT NULL,
  `transaction_ref` varchar(100) NOT NULL,
  `status` enum('pending','completed','failed') NOT NULL DEFAULT 'completed',
  `paid_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `material_report_payment_plans`
--

CREATE TABLE `material_report_payment_plans` (
  `id` int(11) NOT NULL,
  `report_id` int(11) NOT NULL,
  `project_request_id` int(11) NOT NULL,
  `client_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `supervisor_user_id` int(11) DEFAULT NULL,
  `report_revision_number` int(11) NOT NULL DEFAULT 1,
  `plan_type` enum('full','half','monthly') NOT NULL,
  `installment_count` int(11) NOT NULL,
  `total_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `installment_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `paid_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `remaining_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `completed_installments` int(11) NOT NULL DEFAULT 0,
  `next_installment_number` int(11) DEFAULT 1,
  `next_due_date` date DEFAULT NULL,
  `status` enum('not_started','partially_paid','fully_paid','overdue') NOT NULL DEFAULT 'not_started',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `material_requests`
--

CREATE TABLE `material_requests` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `supervisor_user_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `hardware_item_id` int(11) DEFAULT NULL,
  `supplier_id` int(11) DEFAULT NULL,
  `material` varchar(150) NOT NULL DEFAULT 'Material',
  `material_name` varchar(150) NOT NULL,
  `quantity` varchar(100) NOT NULL,
  `requested_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `unit` varchar(50) DEFAULT NULL,
  `note` text DEFAULT NULL,
  `company_note` text DEFAULT NULL,
  `supplier_note` text DEFAULT NULL,
  `status` enum('pending','approved','payment_requested','paid','rejected','sent_to_supplier','delivering','pending_confirmation','delivered','verified','issue_reported') NOT NULL DEFAULT 'pending',
  `supplier_status` enum('not_sent','pending','delivering','delivered') NOT NULL DEFAULT 'not_sent',
  `supervisor_confirmation_status` enum('waiting_for_supplier','pending_confirmation','confirmed','issue_reported') NOT NULL DEFAULT 'waiting_for_supplier',
  `supplier_sent_at` datetime DEFAULT NULL,
  `supplier_delivered_at` datetime DEFAULT NULL,
  `supervisor_confirmed_quantity` decimal(12,2) DEFAULT NULL,
  `supervisor_confirmation_note` text DEFAULT NULL,
  `supervisor_issue_note` text DEFAULT NULL,
  `supervisor_confirmed_by` int(11) DEFAULT NULL,
  `supervisor_confirmed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `material_shortage_payments`
--

CREATE TABLE `material_shortage_payments` (
  `id` int(11) NOT NULL,
  `material_request_id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `project_request_id` int(11) DEFAULT NULL,
  `client_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `supplier_id` int(11) DEFAULT NULL,
  `quantity` decimal(12,2) NOT NULL,
  `unit` varchar(50) DEFAULT NULL,
  `unit_price` decimal(15,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `quote_status` enum('pending','submitted','cancelled') NOT NULL DEFAULT 'pending',
  `quoted_at` datetime DEFAULT NULL,
  `status` enum('pending','completed','failed') NOT NULL DEFAULT 'pending',
  `card_holder` varchar(150) DEFAULT NULL,
  `card_last4` varchar(4) DEFAULT NULL,
  `card_expiry` varchar(5) DEFAULT NULL,
  `transaction_ref` varchar(100) DEFAULT NULL,
  `paid_at` datetime DEFAULT NULL,
  `supplier_paid_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `supplier_payment_status` enum('not_paid','advance_paid','settled') NOT NULL DEFAULT 'not_paid',
  `supplier_advance_paid_at` datetime DEFAULT NULL,
  `supplier_balance_paid_at` datetime DEFAULT NULL,
  `supplier_advance_transaction_ref` varchar(100) DEFAULT NULL,
  `supplier_balance_transaction_ref` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `platform_issues`
--

CREATE TABLE `platform_issues` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `user_name` varchar(255) NOT NULL,
  `user_email` varchar(255) NOT NULL,
  `user_role` varchar(50) NOT NULL,
  `subject` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `status` varchar(50) DEFAULT 'Pending',
  `admin_reply` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `platform_issue_messages`
--

CREATE TABLE `platform_issue_messages` (
  `id` int(11) NOT NULL,
  `issue_id` int(11) NOT NULL,
  `sender_id` int(11) NOT NULL,
  `sender_name` varchar(255) NOT NULL,
  `sender_role` varchar(50) NOT NULL,
  `message` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `projects`
--

CREATE TABLE `projects` (
  `id` int(11) NOT NULL,
  `request_id` int(11) DEFAULT NULL,
  `client_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `title` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `budget` decimal(15,2) DEFAULT NULL,
  `current_stage` varchar(100) DEFAULT 'Planning',
  `progress_percentage` int(11) NOT NULL DEFAULT 0,
  `status` enum('active','on_hold','completed','cancelled') NOT NULL DEFAULT 'active',
  `start_date` date DEFAULT NULL,
  `expected_end_date` date DEFAULT NULL,
  `completed_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `rating` int(11) DEFAULT 0,
  `client_review` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `project_attachments`
--

CREATE TABLE `project_attachments` (
  `id` int(11) NOT NULL,
  `request_id` int(11) NOT NULL,
  `message_id` int(11) DEFAULT NULL,
  `uploaded_by` int(11) DEFAULT NULL,
  `attachment_type` enum('request_image','message_attachment') NOT NULL,
  `original_name` varchar(255) NOT NULL,
  `stored_name` varchar(255) NOT NULL,
  `file_path` varchar(500) NOT NULL,
  `file_url` varchar(500) DEFAULT NULL,
  `mime_type` varchar(100) DEFAULT NULL,
  `file_size` int(11) DEFAULT NULL,
  `download_count` int(11) NOT NULL DEFAULT 0,
  `uploaded_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `project_payments`
--

CREATE TABLE `project_payments` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `request_id` int(11) DEFAULT NULL,
  `client_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `percentage` decimal(5,2) NOT NULL,
  `pending_before` decimal(15,2) NOT NULL DEFAULT 0.00,
  `pending_after` decimal(15,2) NOT NULL DEFAULT 0.00,
  `card_holder` varchar(150) NOT NULL,
  `card_last4` varchar(4) NOT NULL,
  `card_expiry` varchar(5) DEFAULT NULL,
  `transaction_ref` varchar(80) NOT NULL,
  `status` enum('completed','failed','refunded') NOT NULL DEFAULT 'completed',
  `paid_at` datetime NOT NULL DEFAULT current_timestamp(),
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `project_quotations`
--

CREATE TABLE `project_quotations` (
  `id` int(11) NOT NULL,
  `request_id` int(11) NOT NULL,
  `client_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `quotation_title` varchar(200) NOT NULL DEFAULT 'Project Quotation',
  `material_cost` decimal(15,2) NOT NULL DEFAULT 0.00,
  `labor_cost` decimal(15,2) NOT NULL DEFAULT 0.00,
  `transport_cost` decimal(15,2) NOT NULL DEFAULT 0.00,
  `other_cost` decimal(15,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `note` text DEFAULT NULL,
  `status` enum('draft','sent','accepted','rejected') NOT NULL DEFAULT 'draft',
  `sent_at` datetime DEFAULT NULL,
  `accepted_at` datetime DEFAULT NULL,
  `rejected_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `project_requests`
--

CREATE TABLE `project_requests` (
  `id` int(11) NOT NULL,
  `client_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `title` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `special_requirements` text DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `project_type` varchar(100) DEFAULT NULL,
  `site_size` varchar(100) DEFAULT NULL,
  `number_of_floors` varchar(50) DEFAULT NULL,
  `budget` decimal(15,2) DEFAULT NULL,
  `expected_start_date` date DEFAULT NULL,
  `expected_end_date` date DEFAULT NULL,
  `status` enum('pending','confirmed','project_accepted') NOT NULL DEFAULT 'pending',
  `visit_status` enum('not_assigned','assigned','visited','quotation_preparing','quotation_sent','quotation_accepted','quotation_rejected') NOT NULL DEFAULT 'not_assigned',
  `approval_status` enum('not_started','in_discussion','project_accepted','closed') NOT NULL DEFAULT 'not_started',
  `company_note` text DEFAULT NULL,
  `client_note` text DEFAULT NULL,
  `confirmed_by` int(11) DEFAULT NULL,
  `project_accepted_by` int(11) DEFAULT NULL,
  `confirmed_at` datetime DEFAULT NULL,
  `project_accepted_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `project_request_messages`
--

CREATE TABLE `project_request_messages` (
  `id` int(11) NOT NULL,
  `request_id` int(11) NOT NULL,
  `sender_id` int(11) NOT NULL,
  `sender_role` enum('client','construction_company') NOT NULL,
  `message` text DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `project_updates`
--

CREATE TABLE `project_updates` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `supervisor_user_id` int(11) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `update_type` enum('general','progress','milestone','delay','completion') NOT NULL DEFAULT 'general',
  `title` varchar(200) DEFAULT NULL,
  `stage` varchar(150) DEFAULT NULL,
  `note` text DEFAULT NULL,
  `progress_percentage` decimal(5,2) NOT NULL DEFAULT 0.00,
  `status` varchar(50) DEFAULT NULL,
  `client_visible` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `safety_reports`
--

CREATE TABLE `safety_reports` (
  `id` int(11) NOT NULL,
  `project_id` int(11) NOT NULL,
  `supervisor_user_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `issue_type` varchar(100) NOT NULL DEFAULT 'safety',
  `report_type` enum('safety','quality') NOT NULL DEFAULT 'safety',
  `title` varchar(200) NOT NULL,
  `description` text NOT NULL,
  `severity` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
  `status` enum('open','in_progress','resolved') NOT NULL DEFAULT 'open',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `site_visit_stage_materials`
--

CREATE TABLE `site_visit_stage_materials` (
  `id` int(11) NOT NULL,
  `assignment_id` int(11) NOT NULL,
  `request_id` int(11) NOT NULL,
  `supervisor_user_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `stage_order` int(11) NOT NULL,
  `stage_name` varchar(150) NOT NULL,
  `no_material_required` tinyint(1) NOT NULL DEFAULT 0,
  `hardware_item_id` int(11) DEFAULT NULL,
  `item_name_snapshot` varchar(150) DEFAULT NULL,
  `quantity` decimal(12,2) DEFAULT NULL,
  `unit` varchar(50) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supervisor_assignments`
--

CREATE TABLE `supervisor_assignments` (
  `id` int(11) NOT NULL,
  `request_id` int(11) DEFAULT NULL,
  `project_id` int(11) DEFAULT NULL,
  `supervisor_user_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `assigned_by` int(11) DEFAULT NULL,
  `assignment_type` enum('site_visit','project_supervision') NOT NULL,
  `status` enum('assigned','visited','removed') NOT NULL DEFAULT 'assigned',
  `site_visit_note` text DEFAULT NULL,
  `suggested_project_stages` text DEFAULT NULL,
  `visited_at` datetime DEFAULT NULL,
  `assigned_at` datetime NOT NULL DEFAULT current_timestamp(),
  `removed_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_delivery_batches`
--

CREATE TABLE `supplier_delivery_batches` (
  `id` int(11) NOT NULL,
  `final_order_id` int(11) NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `batch_number` int(11) NOT NULL,
  `planned_delivery_date` date NOT NULL,
  `supplier_note` text DEFAULT NULL,
  `status` enum('planned','confirmed','dispatched','received','delayed','cancelled') NOT NULL DEFAULT 'planned',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_delivery_batch_items`
--

CREATE TABLE `supplier_delivery_batch_items` (
  `id` int(11) NOT NULL,
  `batch_id` int(11) NOT NULL,
  `final_order_item_id` int(11) NOT NULL,
  `delivery_quantity` decimal(12,2) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_final_orders`
--

CREATE TABLE `supplier_final_orders` (
  `id` int(11) NOT NULL,
  `client_material_report_id` int(11) NOT NULL,
  `project_request_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `status` enum('sent','confirmed','declined','delivering','completed','cancelled') NOT NULL DEFAULT 'sent',
  `supply_mode` enum('all_at_once','part_by_part','batch_by_batch') NOT NULL DEFAULT 'all_at_once',
  `delivery_plan_status` enum('not_submitted','submitted','approved','revised') NOT NULL DEFAULT 'not_submitted',
  `transport_responsibility` enum('supplier','company','client') NOT NULL DEFAULT 'supplier',
  `supplier_payment_terms` varchar(80) NOT NULL DEFAULT 'half_advance',
  `funding_source` enum('client_funds','company_advance','mixed') NOT NULL DEFAULT 'client_funds',
  `order_total` decimal(15,2) NOT NULL DEFAULT 0.00,
  `client_funded_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `company_advance_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `supplier_paid_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `supplier_pending_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `delivery_address` varchar(255) DEFAULT NULL,
  `site_contact_name` varchar(150) DEFAULT NULL,
  `site_contact_phone` varchar(50) DEFAULT NULL,
  `preferred_delivery_date` date DEFAULT NULL,
  `transport_charge` decimal(15,2) NOT NULL DEFAULT 0.00,
  `transport_contact_name` varchar(150) DEFAULT NULL,
  `transport_contact_phone` varchar(50) DEFAULT NULL,
  `transport_note` text DEFAULT NULL,
  `batch_count` int(11) NOT NULL DEFAULT 1,
  `procurement_approval_status` enum('pending','approved','cancelled') NOT NULL DEFAULT 'pending',
  `approved_at` datetime DEFAULT NULL,
  `payment_status` enum('unpaid','advance_paid','fully_paid') NOT NULL DEFAULT 'unpaid',
  `advance_paid_at` datetime DEFAULT NULL,
  `fully_paid_at` datetime DEFAULT NULL,
  `company_note` text DEFAULT NULL,
  `supplier_note` text DEFAULT NULL,
  `sent_at` datetime DEFAULT NULL,
  `confirmed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_final_order_items`
--

CREATE TABLE `supplier_final_order_items` (
  `id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `report_item_id` int(11) NOT NULL,
  `quote_item_id` int(11) NOT NULL,
  `stage_material_id` int(11) NOT NULL,
  `stage_order` int(11) NOT NULL,
  `stage_name` varchar(150) NOT NULL,
  `item_name_snapshot` varchar(150) NOT NULL,
  `ordered_now_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `ordered_later_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `unit` varchar(50) NOT NULL,
  `unit_price` decimal(15,2) NOT NULL DEFAULT 0.00,
  `line_total` decimal(15,2) NOT NULL DEFAULT 0.00,
  `delivery_date` date DEFAULT NULL,
  `later_delivery_date` date DEFAULT NULL,
  `delivery_note` text DEFAULT NULL,
  `supplier_delivered_at` datetime DEFAULT NULL,
  `status` enum('pending','confirmed','delivering','delivered','cancelled') NOT NULL DEFAULT 'pending',
  `supervisor_confirmation_status` enum('waiting_for_delivery','pending_confirmation','confirmed','issue_reported') NOT NULL DEFAULT 'waiting_for_delivery',
  `supervisor_confirmed_quantity` decimal(12,2) DEFAULT NULL,
  `supervisor_confirmation_note` text DEFAULT NULL,
  `supervisor_issue_note` text DEFAULT NULL,
  `supervisor_confirmed_by` int(11) DEFAULT NULL,
  `supervisor_confirmed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_order_batches`
--

CREATE TABLE `supplier_order_batches` (
  `id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `batch_number` int(11) NOT NULL,
  `expected_delivery_date` date DEFAULT NULL,
  `batch_total` decimal(15,2) NOT NULL DEFAULT 0.00,
  `note` text DEFAULT NULL,
  `status` enum('planned','scheduled','confirmed','delivering','delivered','cancelled') NOT NULL DEFAULT 'planned',
  `confirmed_at` datetime DEFAULT NULL,
  `delivered_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_order_batch_items`
--

CREATE TABLE `supplier_order_batch_items` (
  `id` int(11) NOT NULL,
  `batch_id` int(11) NOT NULL,
  `order_item_id` int(11) DEFAULT NULL,
  `report_item_id` int(11) DEFAULT NULL,
  `quantity` decimal(15,4) NOT NULL DEFAULT 0.0000,
  `unit_price` decimal(15,2) NOT NULL DEFAULT 0.00,
  `line_total` decimal(15,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_order_payments`
--

CREATE TABLE `supplier_order_payments` (
  `id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `project_request_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `payment_type` enum('advance','final','adjustment','refund') NOT NULL,
  `percentage` decimal(5,2) NOT NULL DEFAULT 0.00,
  `amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `card_holder` varchar(150) DEFAULT NULL,
  `card_last4` varchar(4) DEFAULT NULL,
  `card_expiry` varchar(5) DEFAULT NULL,
  `transaction_ref` varchar(100) NOT NULL,
  `status` enum('completed','failed','refunded') NOT NULL DEFAULT 'completed',
  `note` text DEFAULT NULL,
  `paid_at` datetime NOT NULL DEFAULT current_timestamp(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_quotes`
--

CREATE TABLE `supplier_quotes` (
  `id` int(11) NOT NULL,
  `quote_request_id` int(11) NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `material_cost` decimal(15,2) NOT NULL DEFAULT 0.00,
  `delivery_cost` decimal(15,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `availability_note` text DEFAULT NULL,
  `delivery_time` varchar(100) DEFAULT NULL,
  `supplier_note` text DEFAULT NULL,
  `company_response_note` text DEFAULT NULL,
  `status` enum('submitted','accepted','rejected') NOT NULL DEFAULT 'submitted',
  `submitted_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `accepted_at` datetime DEFAULT NULL,
  `rejected_at` datetime DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_quote_items`
--

CREATE TABLE `supplier_quote_items` (
  `id` int(11) NOT NULL,
  `quote_id` int(11) NOT NULL,
  `quote_request_id` int(11) NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `stage_material_id` int(11) NOT NULL,
  `stage_order` int(11) NOT NULL,
  `stage_name` varchar(150) NOT NULL,
  `item_name_snapshot` varchar(150) NOT NULL,
  `quantity` decimal(12,2) NOT NULL,
  `unit` varchar(50) NOT NULL,
  `availability_status` enum('full','partial','later','cannot_supply') NOT NULL DEFAULT 'full',
  `requested_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `available_now_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `deliver_later_quantity` decimal(12,2) NOT NULL DEFAULT 0.00,
  `later_delivery_date` date DEFAULT NULL,
  `unavailable_reason` text DEFAULT NULL,
  `delivery_working_days` int(11) DEFAULT NULL,
  `later_supply_note` text DEFAULT NULL,
  `unit_price` decimal(15,2) NOT NULL DEFAULT 0.00,
  `line_total` decimal(15,2) NOT NULL DEFAULT 0.00,
  `supplier_note` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_quote_requests`
--

CREATE TABLE `supplier_quote_requests` (
  `id` int(11) NOT NULL,
  `project_request_id` int(11) DEFAULT NULL,
  `company_id` int(11) NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `site_visit_assignment_id` int(11) DEFAULT NULL,
  `title` varchar(200) NOT NULL,
  `project_location` varchar(255) DEFAULT NULL,
  `project_type` varchar(100) DEFAULT NULL,
  `site_size` varchar(100) DEFAULT NULL,
  `number_of_floors` varchar(50) DEFAULT NULL,
  `supervisor_report` text DEFAULT NULL,
  `suggested_project_stages` text DEFAULT NULL,
  `message` text DEFAULT NULL,
  `status` enum('pending','quoted','cancelled') NOT NULL DEFAULT 'pending',
  `requested_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `system_notifications`
--

CREATE TABLE `system_notifications` (
  `id` int(11) NOT NULL,
  `recipient_user_id` int(11) NOT NULL,
  `project_request_id` int(11) DEFAULT NULL,
  `order_id` int(11) DEFAULT NULL,
  `order_item_id` int(11) DEFAULT NULL,
  `notification_type` varchar(80) NOT NULL,
  `title` varchar(180) NOT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `read_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','client','construction_company','supplier','supervisor') NOT NULL DEFAULT 'client',
  `employer_company_id` int(11) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `business_registration_no` varchar(100) DEFAULT NULL,
  `company_address` varchar(255) DEFAULT NULL,
  `website_link` varchar(255) DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

-- User seed data omitted from the public repository for privacy.

--
-- Indexes for dumped tables
--

--
-- Indexes for table `client_material_reports`
--
ALTER TABLE `client_material_reports`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_client_material_reports_request` (`project_request_id`),
  ADD KEY `idx_client_material_reports_client` (`client_id`),
  ADD KEY `idx_client_material_reports_company` (`company_id`),
  ADD KEY `idx_client_material_reports_supervisor` (`supervisor_user_id`),
  ADD KEY `idx_client_material_reports_status` (`status`),
  ADD KEY `idx_client_material_reports_start_status` (`start_schedule_status`);

--
-- Indexes for table `client_material_report_charges`
--
ALTER TABLE `client_material_report_charges`
  ADD PRIMARY KEY (`id`),
  ADD KEY `report_id` (`report_id`);

--
-- Indexes for table `client_material_report_items`
--
ALTER TABLE `client_material_report_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_cmri_decision` (`decision_id`),
  ADD KEY `fk_cmri_quote` (`quote_id`),
  ADD KEY `idx_cmri_report` (`report_id`),
  ADD KEY `idx_cmri_supplier` (`supplier_id`),
  ADD KEY `idx_cmri_quote_item` (`quote_item_id`),
  ADD KEY `idx_cmri_stage_material` (`stage_material_id`);

--
-- Indexes for table `company_collaborated_suppliers`
--
ALTER TABLE `company_collaborated_suppliers`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_company_collaborated_suppliers_company` (`company_id`),
  ADD KEY `idx_company_collaborated_suppliers_name` (`supplier_name`),
  ADD KEY `idx_company_collaborated_suppliers_supplier_user` (`supplier_user_id`);

--
-- Indexes for table `company_material_advances`
--
ALTER TABLE `company_material_advances`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_company_material_advance_report` (`report_id`),
  ADD KEY `idx_company_material_advance_company` (`company_id`),
  ADD KEY `idx_company_material_advance_client` (`client_id`);

--
-- Indexes for table `company_supplier_quote_item_decisions`
--
ALTER TABLE `company_supplier_quote_item_decisions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_company_quote_item_decision` (`company_id`,`quote_item_id`),
  ADD KEY `idx_csqid_project_material_decision` (`company_id`,`project_request_id`,`stage_material_id`,`decision`),
  ADD KEY `fk_csqid_stage_material` (`stage_material_id`),
  ADD KEY `idx_csqid_project_request` (`project_request_id`),
  ADD KEY `idx_csqid_company` (`company_id`),
  ADD KEY `idx_csqid_supplier` (`supplier_id`),
  ADD KEY `idx_csqid_quote` (`quote_id`),
  ADD KEY `idx_csqid_quote_item` (`quote_item_id`),
  ADD KEY `idx_csqid_decision` (`decision`),
  ADD KEY `fk_csqid_accepted_stage_material` (`accepted_stage_material_id`);

--
-- Indexes for table `contact_inquiries`
--
ALTER TABLE `contact_inquiries`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_contact_recipient_role` (`recipient_role`),
  ADD KEY `idx_contact_recipient_user_id` (`recipient_user_id`),
  ADD KEY `idx_contact_status` (`status`),
  ADD KEY `idx_contact_created_at` (`created_at`);

--
-- Indexes for table `hardware_items`
--
ALTER TABLE `hardware_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_hardware_item_name` (`item_name`),
  ADD KEY `idx_hardware_items_category` (`category`),
  ADD KEY `idx_hardware_items_active` (`is_active`),
  ADD KEY `idx_hardware_items_search` (`item_name`);

--
-- Indexes for table `labor_attendance`
--
ALTER TABLE `labor_attendance`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_labor_project` (`project_id`),
  ADD KEY `idx_labor_supervisor_user` (`supervisor_user_id`),
  ADD KEY `idx_labor_company` (`company_id`),
  ADD KEY `idx_labor_date` (`attendance_date`);

--
-- Indexes for table `material_report_payments`
--
ALTER TABLE `material_report_payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_material_report_payment_transaction` (`transaction_ref`),
  ADD UNIQUE KEY `uq_material_report_payment_installment` (`payment_plan_id`,`installment_number`),
  ADD KEY `idx_mrp_report` (`report_id`),
  ADD KEY `idx_mrp_client` (`client_id`),
  ADD KEY `idx_mrp_company` (`company_id`),
  ADD KEY `idx_mrp_supervisor` (`supervisor_user_id`),
  ADD KEY `idx_mrp_project_request` (`project_request_id`);

--
-- Indexes for table `material_report_payment_plans`
--
ALTER TABLE `material_report_payment_plans`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_material_report_payment_plan_report` (`report_id`),
  ADD KEY `idx_mrpp_client` (`client_id`),
  ADD KEY `idx_mrpp_company` (`company_id`),
  ADD KEY `idx_mrpp_supervisor` (`supervisor_user_id`),
  ADD KEY `idx_mrpp_project_request` (`project_request_id`);

--
-- Indexes for table `material_requests`
--
ALTER TABLE `material_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_material_project` (`project_id`),
  ADD KEY `idx_material_supervisor_user` (`supervisor_user_id`),
  ADD KEY `idx_material_company` (`company_id`),
  ADD KEY `idx_material_hardware_item` (`hardware_item_id`),
  ADD KEY `idx_material_supplier` (`supplier_id`),
  ADD KEY `idx_material_status` (`status`),
  ADD KEY `idx_material_supplier_status` (`supplier_status`),
  ADD KEY `idx_material_supervisor_confirmation` (`supervisor_confirmation_status`),
  ADD KEY `fk_material_requests_supervisor_confirmed_by` (`supervisor_confirmed_by`);

--
-- Indexes for table `material_shortage_payments`
--
ALTER TABLE `material_shortage_payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_shortage_payment_request` (`material_request_id`),
  ADD KEY `fk_shortage_payment_project` (`project_id`),
  ADD KEY `fk_shortage_payment_client` (`client_id`),
  ADD KEY `fk_shortage_payment_company` (`company_id`),
  ADD KEY `idx_material_shortage_payment_supplier` (`supplier_id`);

--
-- Indexes for table `platform_issues`
--
ALTER TABLE `platform_issues`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `platform_issue_messages`
--
ALTER TABLE `platform_issue_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `issue_id` (`issue_id`);

--
-- Indexes for table `projects`
--
ALTER TABLE `projects`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_projects_request` (`request_id`),
  ADD KEY `idx_projects_client` (`client_id`),
  ADD KEY `idx_projects_company` (`company_id`),
  ADD KEY `idx_projects_status` (`status`);

--
-- Indexes for table `project_attachments`
--
ALTER TABLE `project_attachments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_project_attachments_request` (`request_id`),
  ADD KEY `idx_project_attachments_message` (`message_id`),
  ADD KEY `idx_project_attachments_uploader` (`uploaded_by`),
  ADD KEY `idx_project_attachments_type` (`attachment_type`);

--
-- Indexes for table `project_payments`
--
ALTER TABLE `project_payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_project_payments_transaction_ref` (`transaction_ref`),
  ADD KEY `fk_project_payments_request` (`request_id`),
  ADD KEY `idx_project_payments_project` (`project_id`),
  ADD KEY `idx_project_payments_client` (`client_id`),
  ADD KEY `idx_project_payments_company` (`company_id`),
  ADD KEY `idx_project_payments_paid_at` (`paid_at`);

--
-- Indexes for table `project_quotations`
--
ALTER TABLE `project_quotations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_project_quotations_request` (`request_id`),
  ADD KEY `idx_project_quotations_client` (`client_id`),
  ADD KEY `idx_project_quotations_company` (`company_id`),
  ADD KEY `idx_project_quotations_status` (`status`);

--
-- Indexes for table `project_requests`
--
ALTER TABLE `project_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_project_requests_client` (`client_id`),
  ADD KEY `idx_project_requests_company` (`company_id`),
  ADD KEY `idx_project_requests_status` (`status`),
  ADD KEY `idx_project_requests_approval_status` (`approval_status`),
  ADD KEY `idx_project_requests_confirmed_by` (`confirmed_by`),
  ADD KEY `idx_project_requests_project_accepted_by` (`project_accepted_by`);

--
-- Indexes for table `project_request_messages`
--
ALTER TABLE `project_request_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_project_request_messages_request` (`request_id`),
  ADD KEY `idx_project_request_messages_sender` (`sender_id`);

--
-- Indexes for table `project_updates`
--
ALTER TABLE `project_updates`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_project_updates_project` (`project_id`),
  ADD KEY `idx_project_updates_supervisor_user` (`supervisor_user_id`),
  ADD KEY `idx_project_updates_updated_by` (`updated_by`),
  ADD KEY `idx_project_updates_type` (`update_type`);

--
-- Indexes for table `safety_reports`
--
ALTER TABLE `safety_reports`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_safety_project` (`project_id`),
  ADD KEY `idx_safety_supervisor_user` (`supervisor_user_id`),
  ADD KEY `idx_safety_company` (`company_id`),
  ADD KEY `idx_safety_status` (`status`),
  ADD KEY `idx_safety_severity` (`severity`);

--
-- Indexes for table `site_visit_stage_materials`
--
ALTER TABLE `site_visit_stage_materials`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_stage_material_supervisor_user` (`supervisor_user_id`),
  ADD KEY `fk_stage_material_company` (`company_id`),
  ADD KEY `idx_stage_material_assignment` (`assignment_id`),
  ADD KEY `idx_stage_material_request` (`request_id`),
  ADD KEY `idx_stage_material_stage` (`stage_name`),
  ADD KEY `idx_stage_material_item` (`hardware_item_id`);

--
-- Indexes for table `supervisor_assignments`
--
ALTER TABLE `supervisor_assignments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_site_visit_assignment` (`request_id`,`supervisor_user_id`,`assignment_type`),
  ADD UNIQUE KEY `uq_project_supervisor_assignment` (`project_id`,`supervisor_user_id`,`assignment_type`),
  ADD KEY `idx_supervisor_assignments_request` (`request_id`),
  ADD KEY `idx_supervisor_assignments_project` (`project_id`),
  ADD KEY `idx_supervisor_assignments_supervisor` (`supervisor_user_id`),
  ADD KEY `idx_supervisor_assignments_company` (`company_id`),
  ADD KEY `idx_supervisor_assignments_assigned_by` (`assigned_by`),
  ADD KEY `idx_supervisor_assignments_status` (`status`);

--
-- Indexes for table `supplier_delivery_batches`
--
ALTER TABLE `supplier_delivery_batches`
  ADD PRIMARY KEY (`id`),
  ADD KEY `final_order_id` (`final_order_id`),
  ADD KEY `supplier_id` (`supplier_id`);

--
-- Indexes for table `supplier_delivery_batch_items`
--
ALTER TABLE `supplier_delivery_batch_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `batch_id` (`batch_id`),
  ADD KEY `final_order_item_id` (`final_order_item_id`);

--
-- Indexes for table `supplier_final_orders`
--
ALTER TABLE `supplier_final_orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_sfo_report` (`client_material_report_id`),
  ADD KEY `idx_sfo_request` (`project_request_id`),
  ADD KEY `idx_sfo_company` (`company_id`),
  ADD KEY `idx_sfo_supplier` (`supplier_id`),
  ADD KEY `idx_sfo_status` (`status`);

--
-- Indexes for table `supplier_final_order_items`
--
ALTER TABLE `supplier_final_order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_sfoi_stage_material` (`stage_material_id`),
  ADD KEY `idx_sfoi_order` (`order_id`),
  ADD KEY `idx_sfoi_report_item` (`report_item_id`),
  ADD KEY `idx_sfoi_quote_item` (`quote_item_id`),
  ADD KEY `idx_sfoi_status` (`status`),
  ADD KEY `idx_sfoi_supervisor_confirmed_by` (`supervisor_confirmed_by`);

--
-- Indexes for table `supplier_order_batches`
--
ALTER TABLE `supplier_order_batches`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_supplier_order_batch_number` (`order_id`,`batch_number`),
  ADD KEY `idx_supplier_order_batch_order` (`order_id`);

--
-- Indexes for table `supplier_order_batch_items`
--
ALTER TABLE `supplier_order_batch_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_supplier_order_batch_item_report` (`batch_id`,`report_item_id`),
  ADD KEY `idx_supplier_order_batch_item_batch` (`batch_id`),
  ADD KEY `idx_supplier_order_batch_item_order_item` (`order_item_id`),
  ADD KEY `idx_supplier_order_batch_item_report` (`report_item_id`);

--
-- Indexes for table `supplier_order_payments`
--
ALTER TABLE `supplier_order_payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_supplier_order_payment_phase` (`order_id`,`payment_type`),
  ADD UNIQUE KEY `uq_supplier_order_payment_tx` (`transaction_ref`),
  ADD KEY `idx_supplier_order_payments_project` (`project_request_id`),
  ADD KEY `idx_supplier_order_payments_company` (`company_id`),
  ADD KEY `idx_supplier_order_payments_supplier` (`supplier_id`),
  ADD KEY `idx_supplier_order_payments_status` (`status`);

--
-- Indexes for table `supplier_quotes`
--
ALTER TABLE `supplier_quotes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_supplier_quote_request` (`quote_request_id`,`supplier_id`),
  ADD KEY `idx_supplier_quotes_supplier` (`supplier_id`),
  ADD KEY `idx_supplier_quotes_company` (`company_id`),
  ADD KEY `idx_supplier_quotes_status` (`status`);

--
-- Indexes for table `supplier_quote_items`
--
ALTER TABLE `supplier_quote_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_quote_stage_material` (`quote_id`,`stage_material_id`),
  ADD KEY `idx_supplier_quote_items_quote` (`quote_id`),
  ADD KEY `idx_supplier_quote_items_request` (`quote_request_id`),
  ADD KEY `idx_supplier_quote_items_supplier` (`supplier_id`),
  ADD KEY `idx_supplier_quote_items_company` (`company_id`),
  ADD KEY `idx_supplier_quote_items_stage_material` (`stage_material_id`);

--
-- Indexes for table `supplier_quote_requests`
--
ALTER TABLE `supplier_quote_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_company_supplier_request` (`project_request_id`,`company_id`,`supplier_id`),
  ADD KEY `fk_supplier_quote_requests_site_visit` (`site_visit_assignment_id`),
  ADD KEY `idx_supplier_quote_requests_supplier` (`supplier_id`),
  ADD KEY `idx_supplier_quote_requests_company` (`company_id`),
  ADD KEY `idx_supplier_quote_requests_status` (`status`),
  ADD KEY `idx_supplier_quote_requests_project_request` (`project_request_id`);

--
-- Indexes for table `system_notifications`
--
ALTER TABLE `system_notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_system_notifications_recipient` (`recipient_user_id`,`is_read`,`created_at`),
  ADD KEY `idx_system_notifications_project` (`project_request_id`),
  ADD KEY `idx_system_notifications_order` (`order_id`),
  ADD KEY `idx_system_notifications_order_item` (`order_item_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_users_role` (`role`),
  ADD KEY `idx_users_status` (`status`),
  ADD KEY `idx_users_employer_company` (`employer_company_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `client_material_reports`
--
ALTER TABLE `client_material_reports`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `client_material_report_charges`
--
ALTER TABLE `client_material_report_charges`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `client_material_report_items`
--
ALTER TABLE `client_material_report_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `company_collaborated_suppliers`
--
ALTER TABLE `company_collaborated_suppliers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `company_material_advances`
--
ALTER TABLE `company_material_advances`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `company_supplier_quote_item_decisions`
--
ALTER TABLE `company_supplier_quote_item_decisions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `contact_inquiries`
--
ALTER TABLE `contact_inquiries`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `hardware_items`
--
ALTER TABLE `hardware_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=217;

--
-- AUTO_INCREMENT for table `labor_attendance`
--
ALTER TABLE `labor_attendance`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `material_report_payments`
--
ALTER TABLE `material_report_payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `material_report_payment_plans`
--
ALTER TABLE `material_report_payment_plans`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `material_requests`
--
ALTER TABLE `material_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `material_shortage_payments`
--
ALTER TABLE `material_shortage_payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `platform_issues`
--
ALTER TABLE `platform_issues`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `platform_issue_messages`
--
ALTER TABLE `platform_issue_messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `projects`
--
ALTER TABLE `projects`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `project_attachments`
--
ALTER TABLE `project_attachments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `project_payments`
--
ALTER TABLE `project_payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `project_quotations`
--
ALTER TABLE `project_quotations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `project_requests`
--
ALTER TABLE `project_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `project_request_messages`
--
ALTER TABLE `project_request_messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `project_updates`
--
ALTER TABLE `project_updates`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `safety_reports`
--
ALTER TABLE `safety_reports`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `site_visit_stage_materials`
--
ALTER TABLE `site_visit_stage_materials`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supervisor_assignments`
--
ALTER TABLE `supervisor_assignments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_delivery_batches`
--
ALTER TABLE `supplier_delivery_batches`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_delivery_batch_items`
--
ALTER TABLE `supplier_delivery_batch_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_final_orders`
--
ALTER TABLE `supplier_final_orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_final_order_items`
--
ALTER TABLE `supplier_final_order_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_order_batches`
--
ALTER TABLE `supplier_order_batches`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_order_batch_items`
--
ALTER TABLE `supplier_order_batch_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_order_payments`
--
ALTER TABLE `supplier_order_payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_quotes`
--
ALTER TABLE `supplier_quotes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_quote_items`
--
ALTER TABLE `supplier_quote_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_quote_requests`
--
ALTER TABLE `supplier_quote_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `system_notifications`
--
ALTER TABLE `system_notifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=26;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `client_material_reports`
--
ALTER TABLE `client_material_reports`
  ADD CONSTRAINT `fk_client_material_reports_client` FOREIGN KEY (`client_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_client_material_reports_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_client_material_reports_request` FOREIGN KEY (`project_request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_client_material_reports_supervisor_user` FOREIGN KEY (`supervisor_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `client_material_report_charges`
--
ALTER TABLE `client_material_report_charges`
  ADD CONSTRAINT `client_material_report_charges_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `client_material_reports` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `client_material_report_items`
--
ALTER TABLE `client_material_report_items`
  ADD CONSTRAINT `fk_cmri_decision` FOREIGN KEY (`decision_id`) REFERENCES `company_supplier_quote_item_decisions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cmri_quote` FOREIGN KEY (`quote_id`) REFERENCES `supplier_quotes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cmri_quote_item` FOREIGN KEY (`quote_item_id`) REFERENCES `supplier_quote_items` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cmri_report` FOREIGN KEY (`report_id`) REFERENCES `client_material_reports` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cmri_stage_material` FOREIGN KEY (`stage_material_id`) REFERENCES `site_visit_stage_materials` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cmri_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `company_collaborated_suppliers`
--
ALTER TABLE `company_collaborated_suppliers`
  ADD CONSTRAINT `fk_company_collaborated_suppliers_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_company_collaborated_suppliers_supplier_user` FOREIGN KEY (`supplier_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `company_material_advances`
--
ALTER TABLE `company_material_advances`
  ADD CONSTRAINT `fk_company_material_advance_client` FOREIGN KEY (`client_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_company_material_advance_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_company_material_advance_report` FOREIGN KEY (`report_id`) REFERENCES `client_material_reports` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `company_supplier_quote_item_decisions`
--
ALTER TABLE `company_supplier_quote_item_decisions`
  ADD CONSTRAINT `fk_csqid_accepted_stage_material` FOREIGN KEY (`accepted_stage_material_id`) REFERENCES `site_visit_stage_materials` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_csqid_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_csqid_project_request` FOREIGN KEY (`project_request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_csqid_quote` FOREIGN KEY (`quote_id`) REFERENCES `supplier_quotes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_csqid_quote_item` FOREIGN KEY (`quote_item_id`) REFERENCES `supplier_quote_items` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_csqid_stage_material` FOREIGN KEY (`stage_material_id`) REFERENCES `site_visit_stage_materials` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_csqid_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `labor_attendance`
--
ALTER TABLE `labor_attendance`
  ADD CONSTRAINT `fk_labor_attendance_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_labor_attendance_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_labor_attendance_supervisor_user` FOREIGN KEY (`supervisor_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `material_report_payments`
--
ALTER TABLE `material_report_payments`
  ADD CONSTRAINT `fk_mrp_client` FOREIGN KEY (`client_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mrp_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mrp_plan` FOREIGN KEY (`payment_plan_id`) REFERENCES `material_report_payment_plans` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mrp_project_request` FOREIGN KEY (`project_request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mrp_report` FOREIGN KEY (`report_id`) REFERENCES `client_material_reports` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mrp_supervisor` FOREIGN KEY (`supervisor_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `material_report_payment_plans`
--
ALTER TABLE `material_report_payment_plans`
  ADD CONSTRAINT `fk_mrpp_client` FOREIGN KEY (`client_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mrpp_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mrpp_project_request` FOREIGN KEY (`project_request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mrpp_report` FOREIGN KEY (`report_id`) REFERENCES `client_material_reports` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mrpp_supervisor` FOREIGN KEY (`supervisor_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `material_requests`
--
ALTER TABLE `material_requests`
  ADD CONSTRAINT `fk_material_requests_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_material_requests_hardware_item` FOREIGN KEY (`hardware_item_id`) REFERENCES `hardware_items` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_material_requests_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_material_requests_supervisor_confirmed_by` FOREIGN KEY (`supervisor_confirmed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_material_requests_supervisor_user` FOREIGN KEY (`supervisor_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_material_requests_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `material_shortage_payments`
--
ALTER TABLE `material_shortage_payments`
  ADD CONSTRAINT `fk_shortage_payment_client` FOREIGN KEY (`client_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_shortage_payment_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_shortage_payment_material_request` FOREIGN KEY (`material_request_id`) REFERENCES `material_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_shortage_payment_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `platform_issue_messages`
--
ALTER TABLE `platform_issue_messages`
  ADD CONSTRAINT `platform_issue_messages_ibfk_1` FOREIGN KEY (`issue_id`) REFERENCES `platform_issues` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `projects`
--
ALTER TABLE `projects`
  ADD CONSTRAINT `fk_projects_client` FOREIGN KEY (`client_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_projects_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_projects_request` FOREIGN KEY (`request_id`) REFERENCES `project_requests` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `project_attachments`
--
ALTER TABLE `project_attachments`
  ADD CONSTRAINT `fk_project_attachments_message` FOREIGN KEY (`message_id`) REFERENCES `project_request_messages` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_attachments_request` FOREIGN KEY (`request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_attachments_uploaded_by` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `project_payments`
--
ALTER TABLE `project_payments`
  ADD CONSTRAINT `fk_project_payments_client` FOREIGN KEY (`client_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_payments_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_payments_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_payments_request` FOREIGN KEY (`request_id`) REFERENCES `project_requests` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `project_quotations`
--
ALTER TABLE `project_quotations`
  ADD CONSTRAINT `fk_project_quotations_client` FOREIGN KEY (`client_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_quotations_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_quotations_request` FOREIGN KEY (`request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `project_requests`
--
ALTER TABLE `project_requests`
  ADD CONSTRAINT `fk_project_requests_client` FOREIGN KEY (`client_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_requests_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_requests_confirmed_by` FOREIGN KEY (`confirmed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_project_requests_project_accepted_by` FOREIGN KEY (`project_accepted_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `project_request_messages`
--
ALTER TABLE `project_request_messages`
  ADD CONSTRAINT `fk_project_request_messages_request` FOREIGN KEY (`request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_request_messages_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `project_updates`
--
ALTER TABLE `project_updates`
  ADD CONSTRAINT `fk_project_updates_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_updates_supervisor_user` FOREIGN KEY (`supervisor_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_project_updates_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `safety_reports`
--
ALTER TABLE `safety_reports`
  ADD CONSTRAINT `fk_safety_reports_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_safety_reports_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_safety_reports_supervisor_user` FOREIGN KEY (`supervisor_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `site_visit_stage_materials`
--
ALTER TABLE `site_visit_stage_materials`
  ADD CONSTRAINT `fk_stage_material_assignment` FOREIGN KEY (`assignment_id`) REFERENCES `supervisor_assignments` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_stage_material_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_stage_material_hardware_item` FOREIGN KEY (`hardware_item_id`) REFERENCES `hardware_items` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_stage_material_request` FOREIGN KEY (`request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_stage_material_supervisor_user` FOREIGN KEY (`supervisor_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supervisor_assignments`
--
ALTER TABLE `supervisor_assignments`
  ADD CONSTRAINT `fk_supervisor_assignments_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_supervisor_assignments_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supervisor_assignments_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supervisor_assignments_request` FOREIGN KEY (`request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supervisor_assignments_supervisor_user` FOREIGN KEY (`supervisor_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supplier_delivery_batches`
--
ALTER TABLE `supplier_delivery_batches`
  ADD CONSTRAINT `supplier_delivery_batches_ibfk_1` FOREIGN KEY (`final_order_id`) REFERENCES `supplier_final_orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `supplier_delivery_batches_ibfk_2` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supplier_delivery_batch_items`
--
ALTER TABLE `supplier_delivery_batch_items`
  ADD CONSTRAINT `supplier_delivery_batch_items_ibfk_1` FOREIGN KEY (`batch_id`) REFERENCES `supplier_delivery_batches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `supplier_delivery_batch_items_ibfk_2` FOREIGN KEY (`final_order_item_id`) REFERENCES `supplier_final_order_items` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supplier_final_orders`
--
ALTER TABLE `supplier_final_orders`
  ADD CONSTRAINT `fk_sfo_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_sfo_report` FOREIGN KEY (`client_material_report_id`) REFERENCES `client_material_reports` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_sfo_request` FOREIGN KEY (`project_request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_sfo_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supplier_final_order_items`
--
ALTER TABLE `supplier_final_order_items`
  ADD CONSTRAINT `fk_sfoi_order` FOREIGN KEY (`order_id`) REFERENCES `supplier_final_orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_sfoi_quote_item` FOREIGN KEY (`quote_item_id`) REFERENCES `supplier_quote_items` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_sfoi_report_item` FOREIGN KEY (`report_item_id`) REFERENCES `client_material_report_items` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_sfoi_stage_material` FOREIGN KEY (`stage_material_id`) REFERENCES `site_visit_stage_materials` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_sfoi_supervisor_confirmed_by` FOREIGN KEY (`supervisor_confirmed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `supplier_order_batches`
--
ALTER TABLE `supplier_order_batches`
  ADD CONSTRAINT `fk_supplier_order_batch_order` FOREIGN KEY (`order_id`) REFERENCES `supplier_final_orders` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supplier_order_batch_items`
--
ALTER TABLE `supplier_order_batch_items`
  ADD CONSTRAINT `fk_supplier_order_batch_item_batch` FOREIGN KEY (`batch_id`) REFERENCES `supplier_order_batches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_order_batch_item_order_item` FOREIGN KEY (`order_item_id`) REFERENCES `supplier_final_order_items` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_order_batch_item_report` FOREIGN KEY (`report_item_id`) REFERENCES `client_material_report_items` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supplier_order_payments`
--
ALTER TABLE `supplier_order_payments`
  ADD CONSTRAINT `fk_supplier_order_payments_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_order_payments_order` FOREIGN KEY (`order_id`) REFERENCES `supplier_final_orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_order_payments_project` FOREIGN KEY (`project_request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_order_payments_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supplier_quotes`
--
ALTER TABLE `supplier_quotes`
  ADD CONSTRAINT `fk_supplier_quotes_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_quotes_request` FOREIGN KEY (`quote_request_id`) REFERENCES `supplier_quote_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_quotes_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supplier_quote_items`
--
ALTER TABLE `supplier_quote_items`
  ADD CONSTRAINT `fk_supplier_quote_items_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_quote_items_quote` FOREIGN KEY (`quote_id`) REFERENCES `supplier_quotes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_quote_items_quote_request` FOREIGN KEY (`quote_request_id`) REFERENCES `supplier_quote_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_quote_items_stage_material` FOREIGN KEY (`stage_material_id`) REFERENCES `site_visit_stage_materials` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_quote_items_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supplier_quote_requests`
--
ALTER TABLE `supplier_quote_requests`
  ADD CONSTRAINT `fk_supplier_quote_requests_company` FOREIGN KEY (`company_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_supplier_quote_requests_project_request` FOREIGN KEY (`project_request_id`) REFERENCES `project_requests` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_supplier_quote_requests_site_visit` FOREIGN KEY (`site_visit_assignment_id`) REFERENCES `supervisor_assignments` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_supplier_quote_requests_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `system_notifications`
--
ALTER TABLE `system_notifications`
  ADD CONSTRAINT `fk_system_notifications_order` FOREIGN KEY (`order_id`) REFERENCES `supplier_final_orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_system_notifications_order_item` FOREIGN KEY (`order_item_id`) REFERENCES `supplier_final_order_items` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_system_notifications_project` FOREIGN KEY (`project_request_id`) REFERENCES `project_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_system_notifications_recipient` FOREIGN KEY (`recipient_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_employer_company` FOREIGN KEY (`employer_company_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
