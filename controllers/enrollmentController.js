import mongoose from "mongoose";
import Enrollment from "../models/Enrollment.js";
import Store from "../models/Store.js";
import Student from "../models/Student.js";
import Course from "../models/Course.js";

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

export const getEnrollments = async (req, res, next) => {
  try {
    const storeId = await getStoreId(req);
    const { status, search = "" } = req.query;

    const filter = { storeId };
    if (status && ["In Progress", "Completed"].includes(status)) {
      filter.status = status;
    }

    const enrollments = await Enrollment.find(filter)
      .populate("studentId")
      .populate("courseId")
      .sort({ createdAt: -1 });

    const filtered = enrollments.filter((enrollment) => {
      if (!search) return true;
      const searchText = search.toLowerCase();
      const studentName = enrollment.studentId?.name || "";
      const studentEmail = enrollment.studentId?.email || "";
      const courseTitle = enrollment.courseId?.title || "";
      return [studentName, studentEmail, courseTitle].some((value) =>
        value.toLowerCase().includes(searchText)
      );
    });

    res.json({ success: true, data: filtered });
  } catch (error) {
    next(error);
  }
};

export const getEnrollmentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid enrollment id." });
    }

    const storeId = await getStoreId(req);
    const enrollment = await Enrollment.findOne({ _id: id, storeId })
      .populate("studentId")
      .populate("courseId");

    if (!enrollment) {
      return res.status(404).json({ success: false, message: "Enrollment not found." });
    }

    res.json({ success: true, data: enrollment });
  } catch (error) {
    next(error);
  }
};

export const createEnrollment = async (req, res, next) => {
  try {
    const { studentId, courseId, enrollmentDate, status } = req.body;

    if (!studentId || !courseId) {
      return res.status(400).json({ success: false, message: "Student and course are required." });
    }

    if (!mongoose.isValidObjectId(studentId) || !mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid student or course id." });
    }

    const storeId = await getStoreId(req);
    const student = await Student.findOne({ _id: studentId, storeId });
    const course = await Course.findOne({ _id: courseId, storeId });

    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found." });
    }

    const existingEnrollment = await Enrollment.findOne({ storeId, studentId, courseId });
    if (existingEnrollment) {
      return res.status(409).json({ success: false, message: "This student is already enrolled in this course." });
    }

    const enrollment = await Enrollment.create({
      storeId,
      studentId,
      courseId,
      enrollmentDate: enrollmentDate ? new Date(enrollmentDate) : new Date(),
      status: status === "Completed" ? "Completed" : "In Progress",
    });

    res.status(201).json({ success: true, data: enrollment, message: "Enrollment created successfully." });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "This student is already enrolled in this course." });
    }
    next(error);
  }
};

export const updateEnrollment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid enrollment id." });
    }

    const storeId = await getStoreId(req);
    const enrollment = await Enrollment.findOne({ _id: id, storeId });

    if (!enrollment) {
      return res.status(404).json({ success: false, message: "Enrollment not found." });
    }

    const { status } = req.body;
    if (status && ["In Progress", "Completed"].includes(status)) {
      enrollment.status = status;
    }

    if (req.body.enrollmentDate) {
      enrollment.enrollmentDate = new Date(req.body.enrollmentDate);
    }

    await enrollment.save();
    res.json({ success: true, data: enrollment, message: "Enrollment updated successfully." });
  } catch (error) {
    next(error);
  }
};

export const deleteEnrollment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid enrollment id." });
    }

    const storeId = await getStoreId(req);
    const enrollment = await Enrollment.findOne({ _id: id, storeId });

    if (!enrollment) {
      return res.status(404).json({ success: false, message: "Enrollment not found." });
    }

    await enrollment.deleteOne();
    res.json({ success: true, message: "Enrollment deleted successfully." });
  } catch (error) {
    next(error);
  }
};
