package org.slick.config;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class CloudinaryConfig {

    @Bean
    Cloudinary cloudinary(AppProperties props) {
        AppProperties.Cloudinary c = props.cloudinary();
        return new Cloudinary(ObjectUtils.asMap(
                "cloud_name", nullToEmpty(c.cloudName()),
                "api_key", nullToEmpty(c.apiKey()),
                "api_secret", nullToEmpty(c.apiSecret()),
                "secure", true));
    }

    private static String nullToEmpty(String s) {
        return s == null ? "" : s;
    }
}
