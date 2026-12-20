import React from "react";
import ProfileModal from "@/components/ui/navBar/profileModal";

const Profile = () => {
  return (
    <div className="min-h-screen w-full bg-[#fafafc] py-8 px-4">
      <ProfileModal isOpen={true} embedded={true} />
    </div>
  );
};

export default Profile;
