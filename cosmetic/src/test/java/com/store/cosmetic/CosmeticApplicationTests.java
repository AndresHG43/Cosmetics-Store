package com.store.cosmetic;

import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
@Disabled("Requires running PostgreSQL database")
class CosmeticApplicationTests {

	@Test
	void contextLoads() {
		CosmeticApplication.main(new String[] {});
	}

}
