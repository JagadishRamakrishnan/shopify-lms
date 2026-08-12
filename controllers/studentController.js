import mongoose from "mongoose";
import Student from "../models/Student.js";
import Store from "../models/Store.js";
import Enrollment from "../models/Enrollment.js";

const getStoreId = async (req) => {
  const shopDomain = req.headers["x-shop-domain"] || req.query.shop || "demo-shop.myshopify.com";

  let store = await Store.findOne({ shopDomain: String(shopDomain).toLowerCase() });

  if (!store) {
    store = await Store.create({
      shopDomain: String(shopDomain).toLowerCase(),
      shopName: String(shopDomain).split(".")[0] || "Shopify Store",
    });
  }

  return store._id;
};

export const getStudents = async (req, res, next) => {
  try {
    const storeId = await getStoreId(req);
    const { search = "" } = req.query;

    const filter = { storeId };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const students = await Student.find(filter).sort({ createdAt: -1 });
    const studentIds = students.map((student) => student._id);

    const enrollments = await Enrollment.find({ storeId, studentId: { $in: studentIds } }).populate("courseId");

    const enrichedStudents = students.map((student) => {
      const studentEnrollments = enrollments.filter(
        (enrollment) => enrollment.studentId.toString() === student._id.toString()
      );

      return {
        ...student.toObject(),
        enrolledCourseCount: studentEnrollments.length,
        enrollments: studentEnrollments.map((enrollment) => ({
          _id: enrollment._id,
          courseTitle: enrollment.courseId?.title || "Course",
          courseStatus: enrollment.courseId?.status || "Inactive",
          status: enrollment.status,
          enrollmentDate: enrollment.enrollmentDate,
        })),
      };
    });

    res.json({ success: true, data: enrichedStudents });
  } catch (error) {
    next(error);
  }
};

export const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid student id." });
    }

    const storeId = await getStoreId(req);
    const student = await Student.findOne({ _id: id, storeId });

    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    const enrollments = await Enrollment.find({ storeId, studentId: student._id }).populate("courseId");

    res.json({
      success: true,
      data: {
        ...student.toObject(),
        enrolledCourseCount: enrollments.length,
        enrollments: enrollments.map((enrollment) => ({
          _id: enrollment._id,
          courseId: enrollment.courseId?._id,
          courseTitle: enrollment.courseId?.title || "Course",
          courseStatus: enrollment.courseId?.status || "Inactive",
          status: enrollment.status,
          enrollmentDate: enrollment.enrollmentDate,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createStudent = async (req, res, next) => {
  try {
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({ success: false, message: "Student name and email are required." });
    }

    const validatedEmail = String(email).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(validatedEmail)) {
      return res.status(400).json({ success: false, message: "Please provide a valid email address." });
    }

    const storeId = await getStoreId(req);

    const student = await Student.create({
      storeId,
      name: String(name).trim(),
      email: validatedEmail.toLowerCase(),
    });

    res.status(201).json({ success: true, data: student, message: "Student created successfully." });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "A student with this email already exists for this store." });
    }
    next(error);
  }
};

export const updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid student id." });
    }

    const storeId = await getStoreId(req);
    const student = await Student.findOne({ _id: id, storeId });

    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    const { name, email } = req.body;
    if (name !== undefined) student.name = String(name).trim();
    if (email !== undefined) {
      student.email = String(email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
        return res.status(400).json({ success: false, message: "Please provide a valid email address." });
      }
    }

    if (!student.name || !student.email) {
      return res.status(400).json({ success: false, message: "Student validation failed." });
    }

    await student.save();
    res.json({ success: true, data: student, message: "Student updated successfully." });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "A student with this email already exists for this store." });
    }
    next(error);
  }
};
