import Course from "../models/Course.js";
import Student from "../models/Student.js";
import Enrollment from "../models/Enrollment.js";
import Store from "../models/Store.js";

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

export const getDashboardStats = async (req, res, next) => {
  try {
    const storeId = await getStoreId(req);

    const [totalCourses, totalStudents, totalEnrollments, completedEnrollments, inProgressEnrollments, recentEnrollments] = await Promise.all([
      Course.countDocuments({ storeId }),
      Student.countDocuments({ storeId }),
      Enrollment.countDocuments({ storeId }),
      Enrollment.countDocuments({ storeId, status: "Completed" }),
      Enrollment.countDocuments({ storeId, status: "In Progress" }),
      Enrollment.find({ storeId })
        .populate("studentId")
        .populate("courseId")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const stats = {
      totalCourses,
      totalStudents,
      totalEnrollments,
      completedEnrollments,
      activeEnrollments: inProgressEnrollments,
      recentEnrollments: recentEnrollments.map((enrollment) => ({
        id: enrollment._id,
        studentName: enrollment.studentId?.name || "Unknown Student",
        studentEmail: enrollment.studentId?.email || "",
        courseTitle: enrollment.courseId?.title || "Unknown Course",
        enrollmentDate: enrollment.enrollmentDate,
        status: enrollment.status,
      })),
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

export const getRecentEnrollments = async (req, res, next) => {
  try {
    const storeId = await getStoreId(req);

    const recentEnrollments = await Enrollment.find({ storeId })
      .populate("studentId")
      .populate("courseId")
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      data: recentEnrollments.map((enrollment) => ({
        id: enrollment._id,
        studentName: enrollment.studentId?.name || "Unknown Student",
        studentEmail: enrollment.studentId?.email || "",
        courseTitle: enrollment.courseId?.title || "Unknown Course",
        enrollmentDate: enrollment.enrollmentDate,
        status: enrollment.status,
      })),
    });
  } catch (error) {
    next(error);
  }
};
