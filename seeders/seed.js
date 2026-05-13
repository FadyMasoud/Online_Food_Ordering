require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const { sequelize, User, Category, Product } = require('../models');

async function seed() {
  try {
    await sequelize.sync({ force: true });
    console.log('Tables created');

    // Admin user
    const adminHash = await bcrypt.hash('admin123', 12);
    await User.create({
      name: 'Admin User',
      email: 'admin@yumdash.com',
      password_hash: adminHash,
      role: 'admin',
      phone: '+1234567890',
      address: '123 Admin Street'
    });

    // Regular user
    const userHash = await bcrypt.hash('user123', 12);
    await User.create({
      name: 'John Doe',
      email: 'user@yumdash.com',
      password_hash: userHash,
      role: 'user',
      phone: '+0987654321',
      address: '456 User Ave'
    });

    console.log('Users seeded');

    // Categories
    const categories = await Category.bulkCreate([
      { name_en: 'Burgers',     name_ar: 'برجر',       sort_order: 1 },
      { name_en: 'Pizza',       name_ar: 'بيتزا',      sort_order: 2 },
      { name_en: 'Sushi',       name_ar: 'سوشي',       sort_order: 3 },
      { name_en: 'Salads',      name_ar: 'سلطات',      sort_order: 4 },
      { name_en: 'Desserts',    name_ar: 'حلويات',     sort_order: 5 },
      { name_en: 'Drinks',      name_ar: 'مشروبات',    sort_order: 6 }
    ]);

    console.log('Categories seeded');

    // Products
    const products = [
      // Burgers
      { category_id: categories[0].id, name_en: 'Classic Smash Burger', name_ar: 'برجر كلاسيك', description_en: 'Double smash patty, cheddar cheese, pickles, special sauce', description_ar: 'باتي مضغوط مزدوج، جبن شيدر، مخللات، صلصة خاصة', price: 12.99, stock: 50, is_featured: true, is_active: true },
      { category_id: categories[0].id, name_en: 'BBQ Bacon Burger', name_ar: 'برجر بيكون بي بي كيو', description_en: 'Beef patty, crispy bacon, BBQ sauce, caramelized onions', description_ar: 'باتي لحم بقري، بيكون مقرمش، صلصة بي بي كيو، بصل مكرمل', price: 14.99, stock: 40, is_featured: true, is_active: true },
      { category_id: categories[0].id, name_en: 'Mushroom Swiss Burger', name_ar: 'برجر مشروم سويسري', description_en: 'Beef patty, sautéed mushrooms, Swiss cheese, garlic aioli', description_ar: 'باتي لحم، مشروم مقلي، جبن سويسري، صلصة ثوم', price: 13.99, stock: 35, is_featured: false, is_active: true },

      // Pizza
      { category_id: categories[1].id, name_en: 'Margherita Pizza', name_ar: 'بيتزا مارغريتا', description_en: 'Fresh tomato sauce, mozzarella, fresh basil', description_ar: 'صلصة طماطم طازجة، موزاريلا، ريحان طازج', price: 15.99, stock: 30, is_featured: true, is_active: true },
      { category_id: categories[1].id, name_en: 'Pepperoni Supreme', name_ar: 'بيتزا بيبروني سوبريم', description_en: 'Loaded pepperoni, cheese blend, tomato sauce', description_ar: 'بيبروني وفير، مزيج جبن، صلصة طماطم', price: 17.99, stock: 30, is_featured: true, is_active: true },
      { category_id: categories[1].id, name_en: 'BBQ Chicken Pizza', name_ar: 'بيتزا دجاج بي بي كيو', description_en: 'Grilled chicken, red onion, BBQ base, cilantro', description_ar: 'دجاج مشوي، بصل أحمر، قاعدة بي بي كيو، كزبرة', price: 16.99, stock: 25, is_featured: false, is_active: true },

      // Sushi
      { category_id: categories[2].id, name_en: 'Salmon Roll (8 pcs)', name_ar: 'رول سلمون (٨ قطع)', description_en: 'Fresh salmon, avocado, cucumber, soy paper', description_ar: 'سلمون طازج، أفوكادو، خيار، ورق صويا', price: 18.99, stock: 20, is_featured: true, is_active: true },
      { category_id: categories[2].id, name_en: 'Dragon Roll (8 pcs)', name_ar: 'رول التنين (٨ قطع)', description_en: 'Shrimp tempura, crab, avocado top, eel sauce', description_ar: 'جمبري تمبورا، كاب، أفوكادو فوق، صلصة أنقليس', price: 21.99, stock: 15, is_featured: false, is_active: true },

      // Salads
      { category_id: categories[3].id, name_en: 'Caesar Salad', name_ar: 'سلطة سيزر', description_en: 'Romaine lettuce, parmesan, croutons, caesar dressing', description_ar: 'خس روماني، جبن بارميزان، خبز محمص، صلصة سيزر', price: 9.99, stock: 50, is_featured: false, is_active: true },
      { category_id: categories[3].id, name_en: 'Greek Salad', name_ar: 'سلطة يونانية', description_en: 'Tomatoes, cucumber, olives, feta cheese, olive oil', description_ar: 'طماطم، خيار، زيتون، جبن فيتا، زيت زيتون', price: 10.99, stock: 45, is_featured: false, is_active: true },

      // Desserts
      { category_id: categories[4].id, name_en: 'Chocolate Lava Cake', name_ar: 'كيكة لافا شوكولاتة', description_en: 'Warm chocolate cake with molten center, vanilla ice cream', description_ar: 'كيكة شوكولاتة دافئة بمركز سائل، آيس كريم فانيليا', price: 8.99, stock: 25, is_featured: true, is_active: true },
      { category_id: categories[4].id, name_en: 'Cheesecake Slice', name_ar: 'شريحة تشيزكيك', description_en: 'New York style cheesecake with strawberry compote', description_ar: 'تشيزكيك على الطريقة النيويوركية مع مربى فراولة', price: 7.99, stock: 30, is_featured: false, is_active: true },

      // Drinks
      { category_id: categories[5].id, name_en: 'Fresh Lemonade', name_ar: 'ليمونادة طازجة', description_en: 'Freshly squeezed lemon, mint, sparkling water', description_ar: 'ليمون معصور طازج، نعناع، مياه غازية', price: 4.99, stock: 100, is_featured: false, is_active: true },
      { category_id: categories[5].id, name_en: 'Mango Smoothie', name_ar: 'عصير مانجو', description_en: 'Fresh mango blend with yogurt and honey', description_ar: 'خلطة مانجو طازجة مع زبادي وعسل', price: 5.99, stock: 80, is_featured: true, is_active: true }
    ];

    await Product.bulkCreate(products);
    console.log('Products seeded');

    console.log('\n✅ Database seeded successfully!');
    console.log('Admin: admin@yumdash.com / admin123');
    console.log('User:  user@yumdash.com  / user123');

    await sequelize.close();
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();
