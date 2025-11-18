import { db } from './index';
import { users, bolos, offers } from './schema/index';
import { hashPassword } from '../utils/password';

async function seed() {
  try {
    console.log('🌱 Starting database seed...');

    // Create admin user
    console.log('Creating admin user...');
    const [admin] = await db
      .insert(users)
      .values({
        email: 'admin@bolo.com',
        password: await hashPassword('Admin123!'),
        name: 'Admin User',
        userType: 'admin',
        verified: true,
        bio: 'System administrator',
      })
      .returning();
    console.log(`✓ Created admin: ${admin.email}`);

    // Create seeker users
    console.log('Creating seeker users...');
    const [seeker1] = await db
      .insert(users)
      .values({
        email: 'seeker1@bolo.com',
        password: await hashPassword('Seeker123!'),
        name: 'Jane Seeker',
        userType: 'seeker',
        verified: true,
        bio: 'Always looking for rare items',
      })
      .returning();
    console.log(`✓ Created seeker: ${seeker1.email}`);

    const [seeker2] = await db
      .insert(users)
      .values({
        email: 'seeker2@bolo.com',
        password: await hashPassword('Seeker123!'),
        name: 'John Collector',
        userType: 'seeker',
        verified: true,
        bio: 'Vintage item collector',
      })
      .returning();
    console.log(`✓ Created seeker: ${seeker2.email}`);

    // Create hunter users
    console.log('Creating hunter users...');
    const [hunter1] = await db
      .insert(users)
      .values({
        email: 'hunter1@bolo.com',
        password: await hashPassword('Hunter123!'),
        name: 'Mike Hunter',
        userType: 'hunter',
        verified: true,
        bio: 'Professional item finder with 10+ years experience',
      })
      .returning();
    console.log(`✓ Created hunter: ${hunter1.email}`);

    const [hunter2] = await db
      .insert(users)
      .values({
        email: 'hunter2@bolo.com',
        password: await hashPassword('Hunter123!'),
        name: 'Sarah Finder',
        userType: 'hunter',
        verified: true,
        bio: 'Specializing in rare books and antiques',
      })
      .returning();
    console.log(`✓ Created hunter: ${hunter2.email}`);

    const [hunter3] = await db
      .insert(users)
      .values({
        email: 'hunter3@bolo.com',
        password: await hashPassword('Hunter123!'),
        name: 'Tom Detective',
        userType: 'hunter',
        verified: true,
        bio: 'Expert in finding electronics and collectibles',
      })
      .returning();
    console.log(`✓ Created hunter: ${hunter3.email}`);

    // Create sample BOLOs
    console.log('Creating sample BOLOs...');
    const [bolo1] = await db
      .insert(bolos)
      .values({
        userId: seeker1.id,
        title: 'Rare First Edition Pokemon Card - Charizard',
        description: 'Looking for a first edition holographic Charizard card in mint condition. Must be authenticated and graded.',
        category: 'Collectibles',
        minPrice: 5000,
        maxPrice: 10000,
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        status: 'active',
      })
      .returning();
    console.log(`✓ Created BOLO: ${bolo1.title}`);

    const [bolo2] = await db
      .insert(bolos)
      .values({
        userId: seeker1.id,
        title: 'Vintage Rolex Submariner Watch',
        description: 'Searching for a vintage Rolex Submariner from the 1960s-1970s. Prefer models with original box and papers.',
        category: 'Watches',
        minPrice: 15000,
        maxPrice: 30000,
        deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // 45 days from now
        status: 'active',
      })
      .returning();
    console.log(`✓ Created BOLO: ${bolo2.title}`);

    const [bolo3] = await db
      .insert(bolos)
      .values({
        userId: seeker2.id,
        title: 'First Pressing of The Beatles White Album',
        description: 'Need a first pressing of The Beatles White Album in excellent condition. Serial number must be below 5000.',
        category: 'Music',
        minPrice: 3000,
        maxPrice: 7000,
        deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days from now
        status: 'active',
      })
      .returning();
    console.log(`✓ Created BOLO: ${bolo3.title}`);

    const [bolo4] = await db
      .insert(bolos)
      .values({
        userId: seeker2.id,
        title: 'Signed Copy of "To Kill a Mockingbird"',
        description: 'Looking for a first edition signed copy of "To Kill a Mockingbird" by Harper Lee. Authentication certificate required.',
        category: 'Books',
        minPrice: 8000,
        maxPrice: 15000,
        deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days from now
        status: 'active',
      })
      .returning();
    console.log(`✓ Created BOLO: ${bolo4.title}`);

    const [bolo5] = await db
      .insert(bolos)
      .values({
        userId: seeker1.id,
        title: 'Original Nintendo Entertainment System (NES) in Box',
        description: 'Seeking an original NES console with original box and all accessories. Must be in working condition.',
        category: 'Electronics',
        minPrice: 500,
        maxPrice: 1500,
        deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days from now
        status: 'active',
      })
      .returning();
    console.log(`✓ Created BOLO: ${bolo5.title}`);

    // Create sample offers
    console.log('Creating sample offers...');

    // Offers for BOLO 1 (Charizard card)
    await db.insert(offers).values({
      boloId: bolo1.id,
      hunterId: hunter1.id,
      fee: 7500,
      message: 'I have connections with several card collectors and grading companies. I can find this card within 2 weeks.',
      status: 'pending',
    });
    console.log(`✓ Created offer from ${hunter1.name} for ${bolo1.title}`);

    await db.insert(offers).values({
      boloId: bolo1.id,
      hunterId: hunter3.id,
      fee: 6000,
      message: 'I specialize in Pokemon cards and have found multiple first edition Charizards. Can authenticate and deliver.',
      status: 'accepted',
    });
    console.log(`✓ Created offer from ${hunter3.name} for ${bolo1.title}`);

    // Offers for BOLO 2 (Rolex)
    await db.insert(offers).values({
      boloId: bolo2.id,
      hunterId: hunter1.id,
      fee: 20000,
      message: 'I work with luxury watch dealers worldwide. Can source authenticated vintage Rolex with papers.',
      status: 'pending',
    });
    console.log(`✓ Created offer from ${hunter1.name} for ${bolo2.title}`);

    await db.insert(offers).values({
      boloId: bolo2.id,
      hunterId: hunter2.id,
      fee: 18000,
      message: 'I have access to private watch collectors. Can find and verify authenticity within 30 days.',
      status: 'pending',
    });
    console.log(`✓ Created offer from ${hunter2.name} for ${bolo2.title}`);

    // Offers for BOLO 3 (Beatles album)
    await db.insert(offers).values({
      boloId: bolo3.id,
      hunterId: hunter2.id,
      fee: 5000,
      message: 'Rare vinyl is my specialty. I can locate a first pressing with serial number under 5000 in excellent condition.',
      status: 'pending',
    });
    console.log(`✓ Created offer from ${hunter2.name} for ${bolo3.title}`);

    await db.insert(offers).values({
      boloId: bolo3.id,
      hunterId: hunter3.id,
      fee: 4500,
      message: 'I have relationships with record stores and collectors in the UK. Can source this within 45 days.',
      status: 'pending',
    });
    console.log(`✓ Created offer from ${hunter3.name} for ${bolo3.title}`);

    // Offers for BOLO 4 (To Kill a Mockingbird)
    await db.insert(offers).values({
      boloId: bolo4.id,
      hunterId: hunter2.id,
      fee: 12000,
      message: 'I specialize in rare books and signed editions. I can find an authenticated signed first edition.',
      status: 'pending',
    });
    console.log(`✓ Created offer from ${hunter2.name} for ${bolo4.title}`);

    await db.insert(offers).values({
      boloId: bolo4.id,
      hunterId: hunter1.id,
      fee: 11000,
      message: 'I work with rare book dealers across the US. Can locate and verify authenticity with certificate.',
      status: 'pending',
    });
    console.log(`✓ Created offer from ${hunter1.name} for ${bolo4.title}`);

    // Offers for BOLO 5 (NES)
    await db.insert(offers).values({
      boloId: bolo5.id,
      hunterId: hunter3.id,
      fee: 1000,
      message: 'I have found several complete NES systems. Can deliver one in original box with all accessories.',
      status: 'pending',
    });
    console.log(`✓ Created offer from ${hunter3.name} for ${bolo5.title}`);

    await db.insert(offers).values({
      boloId: bolo5.id,
      hunterId: hunter1.id,
      fee: 800,
      message: 'I know collectors with boxed NES systems. Can test and verify working condition before delivery.',
      status: 'pending',
    });
    console.log(`✓ Created offer from ${hunter1.name} for ${bolo5.title}`);

    console.log('');
    console.log('✅ Database seeded successfully!');
    console.log('');
    console.log('📝 Test Accounts:');
    console.log('━'.repeat(50));
    console.log('Admin:');
    console.log('  Email: admin@bolo.com');
    console.log('  Password: Admin123!');
    console.log('');
    console.log('Seekers:');
    console.log('  Email: seeker1@bolo.com | Password: Seeker123!');
    console.log('  Email: seeker2@bolo.com | Password: Seeker123!');
    console.log('');
    console.log('Hunters:');
    console.log('  Email: hunter1@bolo.com | Password: Hunter123!');
    console.log('  Email: hunter2@bolo.com | Password: Hunter123!');
    console.log('  Email: hunter3@bolo.com | Password: Hunter123!');
    console.log('━'.repeat(50));

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

seed();
