import mongoose from "mongoose";
import Course from "../models/Course.js";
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

export const getCourses = async (req, res, next) => {
  try {
    const storeId = await getStoreId(req);
    const { search = "", status } = req.query;

    const filter = { storeId };
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { instructorName: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ];
    }
    if (status && ["Active", "Inactive"].includes(status)) {
      filter.status = status;
    }

    const courses = await Course.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: courses });
  } catch (error) {
    next(error);
  }
};

export const getCourseById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid course id." });
    }

    const storeId = await getStoreId(req);
    const course = await Course.findOne({ _id: id, storeId });

    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found." });
    }

    res.json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
};

export const createCourse = async (req, res, next) => {
  try {
    const { title, description, instructorName, category, duration, status } = req.body;

    if (!title || !description || !instructorName || !category || !duration) {
      return res.status(400).json({ success: false, message: "All course fields are required." });
    }

    const storeId = await getStoreId(req);

    const course = await Course.create({
      storeId,
      title: String(title).trim(),
      description: String(description).trim(),
      instructorName: String(instructorName).trim(),
      category: String(category).trim(),
      duration: String(duration).trim(),
      status: status === "Inactive" ? "Inactive" : "Active",
    });

    res.status(201).json({ success: true, data: course, message: "Course created successfully." });
  } catch (error) {
    next(error);
  }
};

export const updateCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid course id." });
    }

    const storeId = await getStoreId(req);
    const course = await Course.findOne({ _id: id, storeId });

    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found." });
    }

    const { title, description, instructorName, category, duration, status } = req.body;
    if (title !== undefined) course.title = String(title).trim();
    if (description !== undefined) course.description = String(description).trim();
    if (instructorName !== undefined) course.instructorName = String(instructorName).trim();
    if (category !== undefined) course.category = String(category).trim();
    if (duration !== undefined) course.duration = String(duration).trim();
    if (status) course.status = status === "Inactive" ? "Inactive" : "Active";

    if (!course.title || !course.description || !course.instructorName || !course.category || !course.duration) {
      return res.status(400).json({ success: false, message: "Course validation failed." });
    }

    await course.save();
    res.json({ success: true, data: course, message: "Course updated successfully." });
  } catch (error) {
    next(error);
  }
};

export const deleteCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid course id." });
    }

    const storeId = await getStoreId(req);
    const course = await Course.findOne({ _id: id, storeId });

    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found." });
    }

    await Enrollment.deleteMany({ storeId, courseId: id });
    await course.deleteOne();

    res.json({ success: true, message: "Course deleted successfully." });
  } catch (error) {
    next(error);
  }
};
